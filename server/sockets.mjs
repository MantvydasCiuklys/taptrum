import {
  broadcastCanvas, cancelAnswerGrace, cheer, comeBack, createRoom, hostTimeout, ink, isWaiting, joinPlayer, leavePlayer, members,
  inviteStatus, openRoster, playAction, playingSeat, privateAction, publish, randomHex, recoverRoom, revealIfComplete, roomState,
  holdRoom, reopenRoom, scheduleRemoval, seatExpired, socketState, stopClock, unbind, waitForAnswer,
} from './rooms.mjs'
import { watchBacklog } from './backlog.mjs'
import { atLimit, clientKey, venue, windowLimit } from './clients.mjs'
import { guard, reportScreen } from './contain.mjs'
import { hostAway, hostBlink, hostGrace, hostOffline } from './hosting.mjs'
import { clearMedia, mediaAlbum } from './media.mjs'
import { isDisplay } from './handoff.mjs'
import { claimSeat, withdrawClaim } from './rejoin.mjs'
import { attachScreens } from './screens.mjs'
import { check, cleanText, InvalidAction, TryLater } from './validation.mjs'

const maxRooms = 1000

// A room's links to this process. None of them are part of its saved state.
function link(service, room, client) {
  const { rooms } = service
  return Object.assign(room, {
    client, close: reason => closeRoom(rooms, room, reason), recover: () => recoverRoom(room),
    recorded: result => service.recorded?.(room, result), savable: !!service.recorded,
    narrowed: (instance, eliminated) => service.narrowed?.(room, instance, eliminated),
  })
}

function closeRoom(rooms, room, reason) {
  clearMedia(room)
  rooms.delete(room.code)
  room.tv?.close(reason)
  stopClock(room)
  clearTimeout(room.expiry)
  for (const seat of members(room)) unbind(seat, reason)
}

function refreshExpiry(rooms, room) {
  clearTimeout(room.expiry)
  const delay = room.host.socket ? 3 * 60 * 60_000 : hostTimeout(room)
  room.expiry = setTimeout(() => guard('expiry', undefined, () => closeRoom(rooms, room, 'This room expired.')), delay).unref()
}

const lookUp = (rooms, code) => rooms.get(cleanText(code, 4).toUpperCase())
function slowDown(limit, client) {
  if (limit.blocked(client)) throw new TryLater('Too many attempts. Try again in a minute.')
}

// Codes are short enough to read aloud, so slow down anyone guessing them.
function findRoom({ rooms, wrongCodes }, socket, code) {
  const client = clientKey(socket)
  slowDown(wrongCodes, client)
  const room = lookUp(rooms, code)
  if (!room) wrongCodes.record(client)
  check(room, 'Room not found. Check the code and try again.')
  return room
}

// A held seat always reopens, whatever anyone else on the network has tried.
// Only failures count: they would otherwise reveal which rooms are open.
function findSeat({ rooms, lostSeats }, socket, { code, token }) {
  const room = lookUp(rooms, code)
  const seat = room && members(room).find(p => p.token && p.token === token)
  if (seat && !seatExpired(room, seat, Date.now())) return { room, seat }
  const client = clientKey(socket)
  slowDown(lostSeats, client)
  lostSeats.record(client)
  check(room, 'Room not found. Check the code and try again.')
  throw new InvalidAction('Your seat is no longer available.')
}

// An empty room without a host makes way when its network needs the place.
function makeRoom({ rooms, limits }, client) {
  if (!atLimit(rooms.values(), client, limits.rooms)) return
  const spare = [...rooms.values()].find(room => room.client === client && !room.host.socket &&
    !room.players.length && !room.waiting?.length)
  check(spare, 'Too many rooms are open on this network. End one first.')
  closeRoom(rooms, spare)
}

function enter(service, socket, action) {
  const { rooms } = service
  check(!socket.data.tvOnly, 'The TV is display only.')
  check(!socket.data.session, 'Leave the current room first.')
  let room, seat
  if (action.type === 'create') {
    const client = clientKey(socket)
    const connect = action.tvCode === undefined ? null : service.prepareScreen(socket, action.tvCode)
    check(rooms.size < maxRooms, 'All rooms are busy. Please try again later.')
    makeRoom(service, client)
    do room = createRoom(action.game, action.history, action)
    while (rooms.has(room.code))
    seat = room.host
    rooms.set(room.code, link(service, room, client))
    connect?.(room)
  } else if (action.type === 'resume') {
    ({ room, seat } = findSeat(service, socket, action))
    cancelAnswerGrace(playingSeat(room, seat))
    unbind(seat, 'This seat opened on another device.')
  } else {
    room = findRoom(service, socket, action.code)
    const claim = claimSeat(room, socket, action)
    if (claim.reply) {
      if (claim.asked) publish(room)
      return { reply: claim.reply }
    }
    // The lost phone's key stops working once the host lets a new one in.
    if (claim.seat) {
      seat = claim.seat
      cancelAnswerGrace(seat)
      unbind(seat)
      seat.token = randomHex(24)
    } else seat = joinPlayer(room, action)
  }
  seat.socket = socket
  delete seat.seenAt
  if (seat.missedStart) comeBack(seat)
  if (seat === room.host && seat.playerId) playingSeat(room, seat).connected = true
  socket.data.session = { room, seat }
  if (room.host.socket) refreshExpiry(rooms, room)
  return { room, seat }
}

// Tell the players that the host dropped, and later that one of them may take over.
function offerHosting(rooms, room) {
  const tellAfter = (wait, due) => setTimeout(() => guard('host grace', room, () => {
    if (rooms.get(room.code) === room && due(room)) publish(room)
  }), wait + 50).unref()
  tellAfter(hostBlink, hostOffline)
  tellAfter(hostGrace, hostAway)
}

function depart(rooms, { room, seat }, leaving) {
  unbind(seat, leaving ? 'You left the room.' : undefined)
  if (seat === room.host) {
    if (leaving) closeRoom(rooms, room, 'The host ended the room.')
    else {
      refreshExpiry(rooms, room)
      seat.seenAt = Date.now()
      offerHosting(rooms, room)
      if (seat.playerId) {
        const player = playingSeat(room, seat)
        player.connected = false
        waitForAnswer(room, player)
        revealIfComplete(room)
        publish(room)
      }
    }
    return
  }
  const waiting = isWaiting(room, seat)
  if (leaving) leavePlayer(room, seat)
  else {
    seat.seenAt = Date.now()
    if (openRoster(room) || waiting || isDisplay(seat)) scheduleRemoval(room, seat)
    else waitForAnswer(room, seat)
  }
  if (!waiting) revealIfComplete(room)
  publish(room)
}

function act(service, socket, action, ack) {
  const { rooms } = service
  check(action && typeof action.type === 'string', 'Invalid action.')
  // The home page asks whether a room from an earlier tab is still waiting.
  if (action.type === 'held') {
    const { room, seat } = findSeat(service, socket, action)
    ack({ ok: true, held: seat.socket ? null : { code: room.code, game: room.game, host: seat === room.host } })
    return
  }
  if (action.type === 'invited') {
    const room = findRoom(service, socket, action.code)
    ack({ ok: true, arrival: inviteStatus(room) })
    return
  }
  if (['create', 'join', 'resume'].includes(action.type)) {
    const { room, seat, reply } = enter(service, socket, action)
    if (reply) return ack(reply)
    withdrawClaim(socket)
    ack({ ok: true, code: room.code, token: seat.token })
    publish(room)
    if (isWaiting(room, seat)) socket.emit('state', roomState(room, seat))
    else if (room.game === 'draw') socket.emit('canvas', room.strokes)
    return
  }
  check(socket.data.session, 'Join a room first.')
  const { room, seat } = socket.data.session
  if (action.type === 'leave' || action.type === 'end') {
    check(action.type === 'leave' || seat === room.host, 'Only the host can end the room.')
    ack({ ok: true })
    depart(rooms, { room, seat }, true)
    return
  }
  const timeout = hostTimeout(room)
  const result = playAction(room, seat, action)
  ack({ ok: true, ...result })
  if (room.host.socket || timeout !== hostTimeout(room)) refreshExpiry(rooms, room)
  if (action.type === 'swap' && !result.correct) return
  if (privateAction(action.type)) {
    socket.emit('state', socketState(room, seat))
    return
  }
  publish(room)
  // A start can move existing lobby sockets into the waiting list.
  // Send their private reservation once, before any drawing broadcasts.
  if (action.type === 'start') {
    for (const guest of room.waiting) guest.socket?.emit('state', roomState(room, guest))
  }
  if (room.game === 'draw' && ['start', 'begin', 'gotIt', 'next', 'lobby'].includes(action.type)) broadcastCanvas(room)
}

// Keep each room as its own string, so one bad room can't lose the others.
function saveRooms(rooms) {
  const saved = []
  for (const room of rooms.values()) {
    guard('saving a room', undefined, () => {
      holdRoom(room)
      const seat = ({ socket: _socket, grace: _grace, answerGrace: _answerGrace, ...rest }) => rest
      const { tv, timer: _timer, expiry: _expiry, ...state } = room
      saved.push(JSON.stringify({
        ...state, host: seat(room.host), players: room.players.map(seat), waiting: (room.waiting ?? []).map(seat),
        displays: room.displays?.map(seat),
        tv: tv && { token: tv.token, client: tv.client },
      }))
    })
  }
  return saved
}

function restoreRooms(service, adoptScreen, saved, savedAt) {
  const { rooms } = service
  for (const text of saved) {
    guard('reopening a room', undefined, () => {
      const { tv, ...room } = JSON.parse(text)
      if (rooms.has(room.code)) return
      link(service, room, room.client)
      try {
        reopenRoom(room, savedAt)
        // The new version of the app must be able to show every screen.
        for (const seat of [room.host, ...room.players]) roomState(room, seat)
      } catch (error) {
        stopClock(room)
        for (const seat of members(room)) clearTimeout(seat.grace)
        throw error
      }
      rooms.set(room.code, room)
      if (tv) adoptScreen(room, tv)
      refreshExpiry(rooms, room)
      offerHosting(rooms, room)
    })
  }
}

const viewing = socket => socket.data.session ?? socket.data.tv ?? {}

export function attachRooms(io, limits = venue, recorded = undefined, narrowed = undefined) {
  const rooms = new Map()
  const connections = new Map()
  const actionsByClient = windowLimit(limits.actionsPerSecond, 1000)
  // One bad release could break every phone at once. A few reports are enough.
  const breakages = windowLimit(20, 600_000)
  const { adoptScreen, prepareScreen } = attachScreens(io, socketState, randomHex, limits)
  const service = {
    rooms, limits, recorded, narrowed, prepareScreen,
    wrongCodes: windowLimit(limits.wrongCodes, 60_000), lostSeats: windowLimit(limits.lostSeats, 60_000),
  }
  io.httpServer?.once('close', () => {
    for (const room of rooms.values()) closeRoom(rooms, room)
  })
  io.on('connection', socket => {
    const client = clientKey(socket)
    connections.set(client, (connections.get(client) ?? 0) + 1)
    socket.on('disconnect', () => {
      const left = connections.get(client) - 1
      if (left) connections.set(client, left)
      else connections.delete(client)
    })
    if (connections.get(client) > limits.connections) {
      socket.disconnect(true)
      return
    }
    const sendWhenRead = watchBacklog(socket)
    let since = Date.now(), actions = 0, strokes = 0, syncs = 0, taps = 0
    function tick() {
      if (Date.now() - since >= 1000) {
        since = Date.now()
        actions = strokes = syncs = taps = 0
      }
    }
    // Leaving clears the room and joining sets it, so check on both sides of the event.
    function contain(label, run, refuse = _reply => {}) {
      const { room } = viewing(socket)
      return guard(label, () => room ?? viewing(socket).room, run, refuse)
    }
    socket.on('action', (action, callback) => {
      const ack = typeof callback === 'function' ? callback : () => {}
      contain('action', () => {
        tick()
        actionsByClient.record(client)
        if (++actions > 30 || actionsByClient.blocked(client)) throw new TryLater('Please slow down and try again.')
        act(service, socket, action, ack)
      }, ack)
    })
    socket.on('ink', data => contain('ink', () => {
      tick()
      if (socket.data.session && ++strokes <= 240) ink(socket.data.session, data)
    }))
    socket.on('cheer', kind => contain('cheer', () => {
      tick()
      const { session } = socket.data
      if (session && ++taps <= 8) cheer(session.room, session.seat, kind)
    }))
    socket.on('broken', data => contain('broken', () => {
      const { room } = viewing(socket)
      if (!room || socket.data.broken || breakages.blocked('all')) return
      socket.data.broken = true
      breakages.record('all')
      reportScreen(data, room)
    }))
    socket.on('pulse', callback => {
      if (viewing(socket).room && typeof callback === 'function') callback(Date.now())
    })
    socket.on('sound:cue', request => contain('sound cue', () => {
      tick()
      const {room,seat} = socket.data.session ?? {}
      if (!room || seat !== room.host || room.game !== 'soundbooth' || room.card?.stage !== 'vote' ||
          room.pausedAt != null || !['play','reveal'].includes(room.phase) || ++actions > 30 ||
          request?.instance !== room.gameInstance || request.round !== room.round) return
      const {index,instance,round} = request
      if (index !== -1 && (!Number.isInteger(index) || !room.card.entries[index])) return
      for (const viewer of members(room)) {
        if (viewer !== seat && !isWaiting(room, viewer)) viewer.socket?.volatile.emit('sound:cue',{index,instance,round})
      }
      room.tv?.socket?.volatile.emit('sound:cue',{index,instance,round})
    }))
    // The TV already has the public ballot. Send a pointer only, never
    // the photo or line. A playing host's photo viewer stays private.
    for (const game of ['dub','photo']) {
      const channel = game + ':cue'
      socket.on(channel, request => contain(channel, () => {
        tick()
        const { room, seat } = socket.data.session ?? {}
        if (!room || seat !== room.host || seat.socket !== socket || room.game !== game ||
            (game === 'photo' && seat.playerId) || room.card?.stage !== 'vote' ||
            room.pausedAt != null || !['play','reveal'].includes(room.phase) || ++actions > 30 ||
            request?.game !== game || request.instance !== room.gameInstance ||
            request.round !== room.round || request.phase !== room.phase) return
        const { instance, round, phase, index } = request
        const close = game === 'photo' && index === -1
        if (!close && (!Number.isInteger(index) || index < 0 || !room.card.entries?.[index])) return
        room.tv?.socket?.volatile.emit(channel, { game, instance, round, phase, index })
      }))
    }
    for (const [channel,game] of [['photo:read','photo'],['sound:read','soundbooth']]) {
      socket.on(channel, (request, callback) => {
        if (typeof callback !== 'function') return
        tick()
        if (++syncs > 5) return callback(null)
        sendWhenRead('photos', () => contain('ballot media', () => {
          const { room, seat } = viewing(socket)
          callback(room?.game === game && !isWaiting(room, seat) ? mediaAlbum(room, request) : null)
        }, () => callback(null)))
      })
    }
    socket.on('sync', () => contain('sync', () => {
      tick()
      if (++syncs > 5) return
      sendWhenRead('canvas', () => contain('sync', () => {
        const { room, seat } = viewing(socket)
        if (room?.game === 'draw' && !isWaiting(room, seat)) socket.emit('canvas', room.strokes)
      }))
    }))
    socket.on('disconnect', () => contain('disconnect', () => {
      const asked = withdrawClaim(socket)
      if (asked && rooms.has(asked.code)) publish(asked)
      if (socket.data.session) depart(rooms, socket.data.session, false)
    }))
  })
  return {
    rooms,
    save: () => saveRooms(rooms),
    restore: (saved, savedAt) => restoreRooms(service, adoptScreen, saved, savedAt),
  }
}
