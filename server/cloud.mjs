import {
  refreshPresence,
  check, createRoom, ink, InvalidAction, joinPlayer, leavePlayer, playAction,
  advanceClock, revealIfComplete, roomState, members, isWaiting, seatExpired, playingSeat, hostTimeout, privateAction,
} from './rooms.mjs'
import { report } from './contain.mjs'

const heartbeat = 10_000
const offlineAfter = 22_000
const error = message => ({ ok: false, error: message })
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const credentials = (room, seat) => ({ ok: true, code: room.code, token: seat.token })

function response(input, room, seat, ack, version, canvasVersion) {
  // Waiting guests get a limited scoreboard and no canvas revisions.
  if (isWaiting(room, seat)) {
    const result = { ack, version }
    if (input.action || input.version !== version) result.state = roomState(room, seat)
    return json(result)
  }
  const result = { ack, version, canvasVersion }
  if (input.action || version !== input.version) result.state = roomState(room, seat)
  // The artist already painted their own batch. An unversioned sync always
  // restores the entire drawing, including a blank board after a reset.
  const localInk = room.phase === 'play' && input.round === room.round &&
    room.drawer === playingSeat(room, seat).id && input.ink?.length && input.canvasVersion != null
  if (room.game === 'draw' && canvasVersion !== input.canvasVersion && !localInk) result.canvas = room.strokes
  return json(result)
}

async function create(db, input) {
  await db.prepare('DELETE FROM rooms WHERE expires_at <= ?').bind(Date.now()).run()
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = createRoom(input.action.game, input.action.history, input.action)
    room.host.seenAt = Date.now()
    const write = await db.prepare(`INSERT OR IGNORE INTO rooms
      (code, revision, version, canvas_version, expires_at, snapshot) VALUES (?, ?, 1, 1, ?, ?)`)
      .bind(room.code, crypto.randomUUID(), room.host.seenAt + hostTimeout(room), JSON.stringify(room)).run()
    if (write.meta.changes) return response(input, room, room.host, credentials(room, room.host), 1, 1)
  }
  return json({ ack: error('Couldn’t open a room. Please try again.') }, 503)
}

// Workers don't hold timers or live connections. Evaluate deadlines against
// the server clock whenever any device visits the room.
function advance(room, active, now) {
  let changed = false
  let rosterChanged = false
  // A sleeping inspector frees their cart. Settle an expired belt with
  // presence at its deadline, before applying this poll or reconnect.
  if (room.game === 'bags' && room.phase === 'play' && room.pausedAt == null && now >= room.endAt) {
    for (const session of members(room)) {
      const p = playingSeat(room, session)
      if (p !== room.host) p.connected = !!session.token && room.endAt - session.seenAt < offlineAfter
    }
    changed = advanceClock(room, now)
  }
  for (const session of members(room)) {
    // A linked player's presence follows the host's heartbeat and its seat
    // survives for the lifetime of the host session, including in the lobby.
    const p = playingSeat(room, session)
    if (p === room.host) continue
    if (seatExpired(room, session, now)) {
      leavePlayer(room, p)
      changed = true
      continue
    }
    const connected = !!session.token && (session === active || now - session.seenAt < offlineAfter)
    if (p.connected !== connected) {
      p.connected = connected
      changed = true
      if (!isWaiting(room, p)) rosterChanged = true
    }
  }
  if (refreshPresence(room, now)) changed = true
  if (advanceClock(room, now)) changed = true
  else if (rosterChanged) revealIfComplete(room)
  return changed
}

async function visit(db, input) {
  const { action, requestId } = input
  const joining = action?.type === 'join'
  const resuming = action?.type === 'resume'
  const auth = joining || resuming ? action : input.credentials
  const code = typeof auth?.code === 'string' ? auth.code.trim().toUpperCase() : ''
  check(/^[A-Z]{4}$/.test(code), 'Enter a four-letter room code.')

  // One revision per committed change. The two public versions advance
  // independently, so heartbeats and strokes don't retransmit the roster.
  // A losing writer reloads and reapplies its action to the winning snapshot.
  for (let attempt = 0; attempt < 18; attempt++) {
    const row = await db.prepare('SELECT * FROM rooms WHERE code = ?').bind(code).first()
    const now = Date.now()
    if (!row || row.expires_at <= now) {
      if (joining) return json({ ack: error('Room not found. Check the code and try again.') })
      const closed = 'This room has ended or expired.'
      return json({ ack: error(closed), closed })
    }
    const room = JSON.parse(row.snapshot)
    let seat = members(room).find(p => p.token && p.token === auth.token)
    if (!joining && (!seat || seatExpired(room, seat, now))) {
      const closed = 'Your seat is no longer available.'
      return json({ ack: error(closed), closed })
    }
    let changed = advance(room, joining ? null : seat, now)
    const previousCanvas = room.strokes
    const leaving = action?.type === 'leave' || action?.type === 'end'
    if (leaving && seat === room.host) {
      const removed = await db.prepare('DELETE FROM rooms WHERE code = ? AND revision = ?').bind(code, row.revision).run()
      if (!removed.meta.changes) continue
      return json({ ack: { ok: true }, closed: 'You left the room.' })
    }

    let ack = { ok: true }
    let painted = false
    let privateChange = false
    if (joining) {
      seat = joinPlayer(room, action)
      seat.connected = true
      ack = credentials(room, seat)
      changed = true
    } else if (resuming) {
      ack = credentials(room, seat)
    } else if (leaving) {
      check(action.type === 'leave', 'Only the host can end the room.')
      const waiting = isWaiting(room, seat)
      seat.connected = false
      leavePlayer(room, seat)
      if (!waiting) revealIfComplete(room)
      changed = true
    } else if (requestId && requestId === seat.last?.id) {
      ack = seat.last.ack
    } else {
      if (action) {
        try {
          ack = { ok: true, ...playAction(room, seat, action) }
          // Save personal preferences without broadcasting a room update.
          if (privateAction(action.type)) privateChange = true
          // A missed swap only needs private feedback. Avoid a room-wide
          // update and a database write for every attempted placement.
          else if (action.type !== 'swap' || ack.correct) changed = true
        } catch (reason) {
          if (!(reason instanceof InvalidAction)) throw reason
          ack = error(reason.message)
        }
      }
      if (input.ink && (input.round === undefined || input.round === room.round)) {
        for (const event of input.ink) if (ink({ room, seat }, event)) painted = true
      }
      if (requestId && (painted || (action && ack.ok))) seat.last = { id: requestId, ack }
    }
    const canvasChanged = painted || room.strokes !== previousCanvas
    const version = row.version + Number(changed)
    const canvasVersion = row.canvas_version + Number(canvasChanged)
    if (changed || privateChange || canvasChanged || now - seat.seenAt >= heartbeat) {
      seat.seenAt = now
      // A delegated phone may finish Spotted while the host is asleep.
      // Cap the remaining grace at the regular timeout without expiring
      // the room immediately or extending it on other guests' heartbeats.
      const timeout = hostTimeout(room)
      const expires = Math.max(room.host.seenAt + timeout, Math.min(row.expires_at, now + timeout))
      const write = await db.prepare(`UPDATE rooms SET revision = ?, version = ?, canvas_version = ?,
        expires_at = ?, snapshot = ? WHERE code = ? AND revision = ?`)
        .bind(crypto.randomUUID(), version, canvasVersion, expires,
          JSON.stringify(room), code, row.revision).run()
      if (!write.meta.changes) continue
    }
    if (leaving) return json({ ack, closed: 'You left the room.' })
    return response(input, room, seat, ack, version, canvasVersion)
  }
  return json({ ack: error('Room is busy. Please try again.') }, 503)
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/room') return json({ ack: error('Not found.') }, 404)
    if (request.method !== 'POST') return json({ ack: error('Use POST.') }, 405)
    if (Number(request.headers.get('Content-Length')) > 100_000) return json({ ack: error('Request too large.') }, 413)
    try {
      const text = await request.text()
      if (text.length > 100_000) return json({ ack: error('Request too large.') }, 413)
      const input = JSON.parse(text)
      check(input && typeof input === 'object' && !Array.isArray(input), 'Invalid request.')
      check(!input.action || typeof input.action.type === 'string', 'Invalid action.')
      const {game,games,options,lineup} = input.action ?? {}
      for (const id of ['photo', 'soundbooth']) {
        check(game !== id && ![games,options?.lineup,lineup].some(list => Array.isArray(list) && list.includes(id)),
          (id === 'photo' ? 'Photo Finish' : 'Sound Booth') + ' requires a live Socket.IO room.')
      }
      check(!input.ink || (Array.isArray(input.ink) && input.ink.length <= 100), 'Invalid drawing.')
      if (input.requestId !== undefined) {
        check(typeof input.requestId === 'string' && /^[a-zA-Z0-9-]{16,64}$/.test(input.requestId), 'Invalid request ID.')
      }
      if (input.action?.type === 'create') return await create(env.DB, input)
      return await visit(env.DB, input)
    } catch (reason) {
      if (reason instanceof InvalidAction) return json({ ack: error(reason.message) })
      if (reason instanceof SyntaxError) return json({ ack: error('Invalid request.') }, 400)
      report(reason, 'cloud request')
      return json({ ack: error('Couldn’t reach the room. Please try again.') }, 503)
    }
  },
}
