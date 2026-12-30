import { randomBytes } from 'node:crypto'
import { clientKey, windowLimit } from './clients.mjs'
import { apology, guard, report } from './contain.mjs'
import { members, playingSeat, publish } from './rooms.mjs'
import { groupLimit } from './store.mjs'
import { check, cleanText, InvalidAction, TryLater } from './validation.mjs'

const cookieName = 'taptrum_device'
const cookieDays = 400
const bodyLimit = 4000
// Enough for a very long night. Older results of an unsaved room drop off.
const pendingLimit = 100

const people = room => [...room.players, ...(room.waiting ?? [])].filter(p => p.token !== null)

// Keep tonight's results on the room until a group is saved. They hold seat
// IDs, never names, so anyone who has left by then is simply not included.
export function noteResult(store, room, { game, instance, players, winners }) {
  if (room.sharedPhone) return
  const won = new Set(winners.map(p => p.id))
  room.results = [...(room.results ?? []), {
    id: instance, game, at: Date.now(), players: players.map(p => ({ seat: p.id, won: won.has(p.id) })),
  }].slice(-pendingLimit)
  if (room.group) guard('saving a result', undefined, () => saveResults(store, room))
}

// The group can be created at any point between a tie and its resolution.
// Until then update the queued seats. Afterwards touch only this game's
// eliminated members, even if a phone changed its saved name or left.
export function narrowWins(store, room, instance, eliminated) {
  const result = room.results?.find(entry => entry.id === instance)
  if (result) {
    for (const player of result.players) if (eliminated.includes(player.seat)) player.won = false
  } else if (room.group) {
    const ids = room.players.filter(p => p.member && eliminated.includes(p.id)).map(p => p.member)
    guard('saving sudden death', undefined, () => store.withdrawWins(instance, ids))
  }
}

function saveResults(store, room) {
  const seats = new Map(people(room).map(p => [p.id, p]))
  const group = room.group.id
  while (room.results?.length) {
    const [result] = room.results
    const added = new Map()
    store.transaction(() => {
      const players = []
      for (const { seat: id, won } of result.players) {
        const seat = seats.get(id)
        if (!seat || seat.unsaved) continue
        if (!seat.member) {
          if (store.isFull(group)) continue
          added.set(seat, store.addMember(group, seat))
        }
        players.push({ member: seat.member ?? added.get(seat), won })
      }
      if (players.length) store.record(group, { ...result, players })
    })
    // Made from a typed name. Choosing a saved name later replaces it.
    for (const [seat, member] of added) Object.assign(seat, { member, createdMember: member, provisional: true })
    for (const { seat: id } of result.players) {
      const seat = seats.get(id)
      if (seat?.member) (seat.savedResults ??= []).push(result.id)
    }
    room.results.shift()
  }
}

function detach(room) {
  delete room.group
  for (const seat of people(room)) {
    delete seat.member
    delete seat.provisional
    delete seat.createdMember
    // Opting out lasts for the room, even if its host replaces the group.
    delete seat.savedResults
    delete seat.recheck
  }
}

function attach(store, room, group) {
  if (room.group?.id !== group.id) {
    check(!room.group, 'This room already has a group.')
    room.group = { id: group.id, name: group.name }
  }
  saveResults(store, room)
  publish(room)
}

// Decide who a phone belongs to. Without a choice, only an exact match with
// last time is accepted, because friends often borrow each other's phones.
function chooseMember(store, room, seat, device, choice, { resume, usedElsewhere }) {
  const group = room.group.id
  const taken = new Set(people(room).filter(p => p !== seat && p.member).map(p => p.member))
  const saved = store.members(group)
  const free = saved.filter(m => !taken.has(m.id) && !(seat.provisional && m.id === seat.member))
  const last = device && store.deviceMember(device, group)

  if (choice === undefined) {
    const match = !seat.recheck && free.find(m => m.id === last && m.name.toLowerCase() === seat.name.toLowerCase())
    if ((seat.member && !seat.provisional) || seat.unsaved || !match) {
      return { bind: false, members: seat.member && !seat.provisional ? [] : free, suggested: free.find(m => m.id === last)?.id }
    }
    choice = match.id
  }
  if (choice === 'none') {
    // A recognized phone can opt out, too. Only remove this seat's results
    // from this room. Other games may belong to the same person.
    const { member } = seat
    store.transaction(() => {
      if (member) {
        store.forgetPlays(seat.savedResults ?? [], member)
        if (member === seat.createdMember && !usedElsewhere) store.removeIfEmpty(member)
      }
      if (device) store.forgetDevice(device, group)
    })
    delete seat.member
    delete seat.createdMember
    delete seat.provisional
    delete seat.recheck
    delete seat.savedResults
    seat.unsaved = true
    return { bind: false, members: [] }
  }
  check(!seat.unsaved || resume, 'Saving is off. Choose to save future games first.')
  check(!seat.member || seat.provisional || choice === seat.member, 'You’re already in this group.')
  if (choice === 'new') {
    if (!seat.provisional) {
      check(!store.isFull(group), 'This group is full.')
      seat.member = store.addMember(group, seat)
      seat.createdMember = seat.member
    }
  } else {
    check(typeof choice === 'string' && saved.some(m => m.id === choice), 'Choose a name from the list.')
    check(!taken.has(choice), 'Someone in this room is already using that name.')
    if (seat.provisional && seat.member !== choice) store.transaction(() => {
      store.reassign(seat.savedResults ?? [], seat.member, choice)
      if (!usedElsewhere) store.removeIfEmpty(seat.member)
    })
    if (seat.member !== choice) delete seat.createdMember
    seat.member = choice
  }
  delete seat.provisional
  delete seat.unsaved
  delete seat.recheck
  return { bind: true, members: [] }
}

// Undo a wrong name. Tonight's results leave with the player, and what the
// saved person did on other nights stays with them.
function askAgain(store, room, seat, usedElsewhere) {
  check(!seat.unsaved, 'This player chose not to save. They can change that on their phone.')
  const group = room.group.id
  store.transaction(() => {
    const old = seat.member
    if (old && !seat.provisional) {
      check(!store.isFull(group), 'This group is full.')
      const fresh = store.addMember(group, seat)
      store.reassign(seat.savedResults ?? [], old, fresh)
      if (old === seat.createdMember && !usedElsewhere) store.removeIfEmpty(old)
      seat.member = fresh
      seat.createdMember = fresh
      seat.provisional = true
    }
  })
  seat.recheck = true
}

async function readBody(req) {
  check(/^application\/json\b/i.test(req.headers['content-type'] ?? ''), 'Invalid request.')
  const parts = []
  let size = 0
  for await (const part of req) {
    size += part.length
    check(size <= bodyLimit, 'Request too large.')
    parts.push(part)
  }
  let body
  try {
    body = JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    throw new InvalidAction('Invalid request.')
  }
  check(body && typeof body === 'object' && !Array.isArray(body), 'Invalid request.')
  return body
}

const deviceOf = req => new RegExp('(?:^|;\\s*)' + cookieName + '=([a-f0-9]{48})(?:;|$)').exec(req.headers.cookie ?? '')?.[1]

/**
 * Saved groups over HTTP. A host proves who they are with a Clerk session and
 * a player proves their seat with its token. Only this route sets a cookie.
 *
 * @param {{ store: any, account: ((token: string) => Promise<string>) | null, rooms: Map<string, any>, secure?: boolean, limit?: number }} options
 */
export function groupRoutes({ store, account, rooms, secure = false, limit = 600 }) {
  const requests = windowLimit(limit, 60_000)

  const owner = req => {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1]
    check(token, 'Sign in to use saved groups.')
    return account(token)
  }
  function findSeat({ code, token }) {
    const room = typeof code === 'string' && rooms.get(code)
    const session = room && typeof token === 'string' && members(room).find(p => p.token && p.token === token)
    check(session, 'Your seat is no longer available.')
    // Spectator displays and people still waiting may have valid room
    // credentials. Neither should see or change the saved group roster.
    check(session === room.host || room.players.includes(session), 'Join the game to use saved groups.')
    return { room, session, seat: playingSeat(room, session) }
  }
  function hostRoom(body) {
    const { room, session } = findSeat(body)
    check(session === room.host, 'Only the host can choose the group.')
    return room
  }

  // Everything here belongs to one account, so check that before touching it.
  async function owned(req, body) {
    const id = await owner(req)
    const group = typeof body.group === 'string' && store.group(body.group, id)
    check(group, 'That group is no longer available.')
    return { id, group }
  }
  function savedMember(group, id) {
    const member = store.members(group.id).find(m => m.id === id)
    check(member, 'That person is no longer in the group.')
    return member
  }
  const openRooms = group => [...rooms.values()].filter(room => room.group?.id === group.id)
  const usingNameElsewhere = (room, seat) => !!seat.member && openRooms(room.group)
    .some(other => other !== room && people(other).some(p => p.member === seat.member))
  function notPlaying(group, member) {
    check(!openRooms(group).some(room => people(room).some(p => p.member === member.id)),
      member.name + ' is in an open room. Try again when it ends.')
  }
  const details = group => ({ group, standings: store.standings(group.id), nights: store.nights(group.id) })

  const actions = {
    async details(req, body) {
      return details((await owned(req, body)).group)
    },
    async rename(req, body) {
      const { id, group } = await owned(req, body)
      const name = cleanText(body.name, 30)
      check(name, 'Name the group.')
      check(!store.groups(id).some(g => g.id !== group.id && g.name.toLowerCase() === name.toLowerCase()),
        'You already have a group with that name.')
      store.renameGroup(group.id, id, name)
      for (const room of openRooms(group)) {
        room.group.name = name
        publish(room)
      }
      return details({ ...group, name })
    },
    async merge(req, body) {
      const { group } = await owned(req, body)
      const from = savedMember(group, body.from), into = savedMember(group, body.into)
      check(from.id !== into.id, 'Choose two different people.')
      notPlaying(group, from)
      store.merge(from.id, into.id)
      return details(group)
    },
    async remove(req, body) {
      const { group } = await owned(req, body)
      const member = savedMember(group, body.member)
      notPlaying(group, member)
      store.removeMember(member.id)
      return details(group)
    },
    async askAgain(_req, body) {
      const room = hostRoom(body)
      check(room.group, 'This room has no saved group.')
      const seat = people(room).find(p => p.id === body.player)
      check(seat, 'That player isn’t in the room.')
      askAgain(store, room, seat, usingNameElsewhere(room, seat))
      publish(room)
      return {}
    },
    async list(req) {
      return { groups: store.groups(await owner(req)) }
    },
    async save(req, body) {
      const id = await owner(req)
      const name = cleanText(body.name, 30)
      check(name, 'Name the group.')
      const room = hostRoom(body)
      check(!room.group, 'This room already has a group.')
      const existing = store.groups(id)
      check(existing.length < groupLimit, 'Delete a saved group before adding another.')
      check(!existing.some(g => g.name.toLowerCase() === name.toLowerCase()), 'You already have a group with that name.')
      const group = store.createGroup(id, name)
      try {
        attach(store, room, group)
      } catch (error) {
        detach(room)
        store.deleteGroup(group.id, id)
        throw error
      }
      return { group }
    },
    async open(req, body) {
      const id = await owner(req)
      const room = hostRoom(body)
      const group = typeof body.group === 'string' && store.group(body.group, id)
      check(group, 'That group is no longer available.')
      attach(store, room, group)
      store.touch(group.id)
      return { group }
    },
    async delete(req, body) {
      const id = await owner(req)
      check(typeof body.group === 'string' && store.deleteGroup(body.group, id), 'That group is no longer available.')
      for (const room of rooms.values()) {
        if (room.group?.id !== body.group) continue
        detach(room)
        publish(room)
      }
      return {}
    },
    async standings(_req, body) {
      const { room, seat } = findSeat(body)
      check(room.group, 'This room has no saved group.')
      return { standings: store.standings(room.group.id), nights: store.nights(room.group.id), me: seat.member }
    },
    async member(req, body, res) {
      const { room, seat } = findSeat(body)
      check(room.group, 'This room has no saved group.')
      check(body.groupName === undefined || body.groupName === room.group.name, 'The saved group has changed.')
      check(seat !== room.host, 'Join as a player first.')
      let device = deviceOf(req)
      const { bind, ...reply } = chooseMember(store, room, seat, device, body.choice, {
        resume: body.resume === true,
        usedElsewhere: (seat.provisional || body.choice === 'none') && usingNameElsewhere(room, seat),
      })
      if (bind) {
        device ??= randomBytes(24).toString('hex')
        store.bindDevice(device, room.group.id, seat.member)
        res.setHeader('Set-Cookie', `${cookieName}=${device}; Path=/api/groups; Max-Age=${cookieDays * 86_400}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`)
      }
      if (bind || body.choice === 'none') publish(room)
      return { ...reply, member: seat.provisional ? undefined : seat.member, unsaved: !!seat.unsaved }
    },
  }

  return async function handle(req, res) {
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    const name = req.url.slice('/api/groups/'.length)
    if (!Object.hasOwn(actions, name)) return send(404, { ok: false, error: 'Not found.' })
    if (req.method !== 'POST') return send(405, { ok: false, error: 'Use POST.' })
    // Another site must never act with this visitor's cookie.
    const site = req.headers['sec-fetch-site']
    if (site !== undefined && site !== 'same-origin') return send(403, { ok: false, error: 'Not allowed.' })
    if (!store || !account) return send(503, { ok: false, error: 'Saved groups aren’t available here.' })
    try {
      const client = clientKey({ handshake: { address: req.socket.remoteAddress, headers: req.headers } })
      if (requests.blocked(client)) throw new TryLater('Too many attempts. Try again in a minute.')
      requests.record(client)
      send(200, { ok: true, ...await actions[name](req, await readBody(req), res) })
    } catch (error) {
      if (error instanceof InvalidAction) return send(200, { ok: false, error: error.message })
      report(error, 'saved groups')
      send(500, { ok: false, error: apology })
    }
  }
}
