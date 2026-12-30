import type { Socket } from 'socket.io-client'
import type { Ack, Action, Credentials, Ink, Room, Reservation, Stroke } from './protocol'

type Reply = {
  ack: Ack
  state?: Room|Reservation
  canvas?: Stroke[]
  version?: number
  canvasVersion?: number
  closed?: string
}
type Callback = (error: Error | null, result?: Ack) => void
type Listener = (payload?: unknown) => void

function requestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

// Keep the app's event interface on hosts that serve the game over HTTP.
// One request at a time keeps moves, snapshots and acknowledgments ordered.
export function cloudSocket(): Socket {
  const listeners = new Map<string, Set<Listener>>()
  let credentials: Credentials | undefined
  let room: Room | undefined
  let version: number | undefined
  let canvasVersion: number | undefined
  let pending: { action: Action; done: Callback; deadline: number } | undefined
  let flight: AbortController | undefined
  let polling = false
  let timer: number | undefined
  let failures = 0
  let sync = false
  let ink: Ink[] = []
  let inkDue = 0
  let deadline = 0

  function notify(event: string, value?: unknown) {
    listeners.get(event)?.forEach(listener => listener(value))
  }

  function reset() {
    credentials = room = version = canvasVersion = undefined
    ink = []
    sync = false
  }

  // Keep the big screen and phones close during a live round. Slow down
  // between games and in background tabs. A tap always takes priority.
  function cadence() {
    if(document.hidden)return 4800
    if(!room||room.pausedMs)return 1500
    if(room.flow&&!room.flow.held)return room.endAt?Math.min(450,Math.max(120,deadline-Date.now()+30)):675
    if(room.phase==='lobby'||room.phase==='final')return 1250
    if(room.phase==='reveal'||room.phase==='intro')return 850
    if(room.game==='draw')return 380
    // An untimed game has no end-of-round countdown. Submissions still
    // go immediately, while everyone else receives the shared board.
    if(room.game==='buzzer')return room.buzzer?.state==='open'?350:675
    if(!room.endAt)return room.game==='mosaic'||room.game==='lens'?775:1500
    const untilEnd=deadline-Date.now()
    if(untilEnd<1000)return Math.max(130,Math.min(untilEnd+40,370))
    return room.game==='quiz'||room.game==='recall'||room.game==='signal'?570:775
  }
  function schedule(immediate=false) {
    if (!socket.connected || flight || (!credentials && !pending)) return
    const delay = immediate || pending || sync ? 0 : ink.length ? inkDue - Date.now() : cadence()
    window.clearTimeout(timer)
    timer = window.setTimeout(send, Math.max(delay, 0))
  }

  function visibility(){ schedule(!document.hidden) }

  async function send() {
    const job = pending
    const action = job?.action
    const requestCanvas = sync
    sync = false
    const batch = !action && ink.length ? ink.splice(0, 48) : undefined
    const body = JSON.stringify({
      credentials, action, version, canvasVersion: requestCanvas ? undefined : canvasVersion,
      ink: batch, round: batch ? room?.round : undefined,
      requestId: action || batch ? requestId() : undefined,
    })
    const controller = new AbortController()
    flight = controller
    polling = !job && !batch && !requestCanvas
    const remaining = job ? job.deadline - Date.now() : 3500
    const timeout = window.setTimeout(() => controller.abort(), Math.max(remaining, 0))
    const started = performance.now()
    let response: Reply
    try {
      if (remaining <= 0) throw new Error('Request expired')
      response = await post(body, action, controller.signal)
    } catch {
      if (flight !== controller) return
      socket.disconnect()
      // Reconnecting triggers the app's normal sessionStorage resume flow.
      timer = window.setTimeout(() => socket.connect(), Math.min(8000, 750 * 2 ** failures++))
      return
    } finally {
      window.clearTimeout(timeout)
    }
    if (flight !== controller) return
    flight = undefined
    failures = 0
    notify('latency', performance.now() - started)
    const { ack, state, closed, canvas } = response
    if (job) {
      pending = undefined
      if (ack.ok && ack.token && ack.code) credentials = { token: ack.token, code: ack.code }
      job.done(null, ack)
    }
    if (closed) {
      reset()
      // A kick or room closure may have arrived while an action was queued.
      pending?.done(null, { ok: false, error: closed })
      pending = undefined
      notify('closed', closed)
      return
    }
    version = response.version ?? version
    canvasVersion = response.canvasVersion ?? canvasVersion
    if (state) {
      if (state.phase !== 'play' || state.position !== room?.position || state.drawer !== state.me || state.pausedMs) ink = []
      room = state.phase==='waiting'?undefined:state
      deadline=room?Date.now()+room.endAt-room.serverNow:0
      notify('state', state)
    }
    // Applying echoes to the artist would interrupt an in-progress stroke.
    if (canvas && (requestCanvas || room?.drawer !== room?.me || room?.phase !== 'play')) {
      notify('canvas', canvas)
    }
    schedule()
  }

  const socket = {
    connected: false,
    on(name: string, fn: Listener) {
      if (!listeners.has(name)) listeners.set(name, new Set())
      listeners.get(name)!.add(fn)
      return this
    },
    off(name: string, fn: Listener) {
      listeners.get(name)?.delete(fn)
      return this
    },
    removeAllListeners() {
      listeners.clear()
      return this
    },
    connect() {
      if (this.connected) return this
      window.clearTimeout(timer)
      this.connected = true
      document.addEventListener('visibilitychange',visibility)
      notify('connect')
      return this
    },
    disconnect() {
      document.removeEventListener('visibilitychange',visibility)
      window.clearTimeout(timer)
      flight?.abort()
      flight = undefined
      reset()
      if (this.connected) {
        this.connected = false
        notify('disconnect')
      }
      pending?.done(new Error('Disconnected'))
      pending = undefined
      return this
    },
    timeout(ms: number) {
      return { emit(_: 'action', action: Action, done: Callback) {
        if (pending || !socket.connected) return done(new Error('Unavailable'))
        pending = { action, done, deadline: Date.now() + ms }
        // Never let a delayed background check time out an unsent tap.
        // Ignore its stale response. Moves and canvas work stay serialized.
        if (polling && flight) {
          const stale = flight
          flight = undefined
          stale.abort()
        }
        schedule()
      } }
    },
    emit(name: 'ink' | 'sync', event?: Ink) {
      if (!this.connected) return this
      if (name === 'sync') sync = true
      else if (event && room?.phase === 'play' && room.me === room.drawer && !room.pausedMs && event.position===room.position) {
        if (!ink.length) inkDue = Date.now() + 150
        ink.push(event)
      }
      schedule()
      return this
    },
  }
  return socket as unknown as Socket
}

async function post(body: string, action: Action | undefined, signal: AbortSignal): Promise<Reply> {
  const retryable = !action || !['create', 'join', 'end', 'leave'].includes(action.type)
  for (let attempt = 0; ; attempt++) {
    let busy = false
    try {
      const result = await fetch('/api/room', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal,
      })
      busy = result.status === 503
      if (!result.ok) throw new Error('Room unavailable')
      const response: Reply = await result.json()
      if (typeof response?.ack?.ok !== 'boolean') throw new Error('Invalid room response')
      return response
    } catch (error) {
      // Retry the same mutation ID once. Never duplicate a seat if its
      // creation succeeded but the network dropped the response.
      if (attempt || signal.aborted || (!busy && !retryable)) throw error
      await new Promise(resolve => window.setTimeout(resolve, 200))
    }
  }
}
