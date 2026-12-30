type Hit = [delayMs: number, hz: number, decayMs: number, volume: number, pitchRatio?: number]

// The chimes share a D-major palette. The shorter hits start above their
// resting pitch for a rounded, percussive attack on small phone speakers.
const cues: Record<Sound, Hit[]> = {
  tap: [[0, 320, 65, .08, 1.78]],
  knock: [[0, 384, 56, .094, .57],[4, 768, 34, .045, .74]],
  buzz: [[0, 740, 205, .085, 1.09], [0, 493, 140, .06], [48, 988, 200, .05]],
  tick: [[0, 880, 78, .04, 1.1]],
  lock: [[0, 587, 105, .05, 1.3]],
  ready: [[0, 440, 100, .075, 1.22], [52, 587, 150, .07]],
  join: [[0, 494, 185, .075], [88, 740, 275, .07], [93, 370, 230, .035]],
  play: [[0, 220, 180, .07, 1.55], [0, 440, 130, .06], [73, 494, 135, .065], [146, 587, 325, .09]],
  correct: [[0, 587, 135, .07], [65, 740, 160, .065], [125, 880, 280, .06]],
  wrong: [[0, 330, 145, .066, 1.12], [90, 247, 215, .073, 1.16]],
  reveal: [[0, 880, 160, .05], [85, 740, 215, .065], [155, 294, 360, .07], [162, 587, 360, .065]],
  final: [
    [0, 294, 300, .075], [0, 440, 160, .065], [88, 587, 170, .07],
    [176, 740, 215, .065], [264, 880, 290, .065], [410, 988, 180, .055],
    [540, 294, 540, .075], [550, 740, 485, .05], [565, 1175, 490, .05],
  ],
}

const cooldown = { tap: 68, knock: 90, buzz: 380, tick: 700, lock: 90, ready: 175, join: 280, play: 375, correct: 270, wrong: 250, reveal: 400, final: 1100 }
type Sound = keyof typeof cooldown
let context: AudioContext | undefined
export function getContext(){return context}
let pending: { sound: Sound; time: number } | undefined
const last = new Map<Sound, number>()
const active = new Map<'hit' | 'chime', GainNode>()

export let enabled = true
const changes=new Set<()=>void>()
const running=new Set<()=>void>()
export function onChange(callback:()=>void){
  changes.add(callback)
  return ()=>{changes.delete(callback)}
}
// Browsers keep sound off until the first tap, and again after a phone call.
export function onRunning(callback:()=>void){running.add(callback)}
export const isEnabled=()=>enabled
try { enabled = localStorage.getItem('taptrum-muted') !== 'yes' } catch { /* Storage is optional. */ }

function quiet() {
  pending = undefined
  for (const bus of active.values()) bus.disconnect()
  active.clear()
  last.clear()
}

function resume() {
  if (!context || !enabled || context.state === 'running' || document.hidden) return
  // iOS may report "interrupted" after a phone call or app switch.
  void context.resume().then(() => {
    const next = pending
    pending = undefined
    if (next && performance.now() - next.time < 150) play(next.sound)
  }).catch(() => { /* The next user gesture can retry. */ })
}

export function unlock() {
  if (!enabled || document.hidden) return
  try {
    if (!context || context.state === 'closed') {
      const Audio = window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Audio) return
      context = new Audio()
      context.addEventListener('statechange', () => running.forEach(update => update()))
      // Prime WebKit with one silent frame inside the user gesture.
      const source = context.createBufferSource()
      source.buffer = context.createBuffer(1, 1, context.sampleRate)
      source.connect(context.destination)
      source.start()
    }
    resume()
  } catch { /* Audio may be unavailable in an embedded browser. */ }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => document.hidden ? quiet() : resume())
}

// A short upper partial lends definition to the softer fundamental.
function strike(ctx: AudioContext, bus: GainNode, start: number, [offset, hz, decay, level, bend = 1.017]: Hit) {
  const at = start + offset / 1000
  function partial(frequency: number, duration: number, peak: number) {
    const osc = ctx.createOscillator()
    const envelope = ctx.createGain()
    const end = at + duration
    osc.frequency.setValueAtTime(frequency * bend, at)
    osc.frequency.exponentialRampToValueAtTime(frequency, at + Math.min(.025, duration * .4))
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(peak, at + .003)
    envelope.gain.exponentialRampToValueAtTime(.0001, end - .004)
    envelope.gain.linearRampToValueAtTime(0, end)
    osc.connect(envelope).connect(bus)
    osc.start(at)
    osc.stop(end)
  }
  partial(hz, decay / 1000, level)
  partial(hz * 2.01, decay / 2100, level * .17)
}

// Pitch is a ratio, so one cue can climb a scale.
export function play(sound: Sound, pitch = 1) {
  if (!enabled || !context || document.hidden) return
  const now = performance.now()
  if (context.state !== 'running') {
    pending = { sound, time: now }
    return
  }
  pending = undefined
  const since = (name: Sound) => now - (last.get(name) ?? -Infinity)
  if (since(sound) < cooldown[sound]) return
  // A personal result and the room reveal can arrive in the same update.
  if (sound === 'reveal' && Math.min(since('correct'), since('wrong')) < 250) return
  if (sound === 'tick' && Math.min(since('tap'), since('ready')) < 120) return
  last.set(sound, now)

  const lane = sound === 'tap' || sound === 'tick' || sound === 'lock' ? 'hit' : 'chime'
  const start = context.currentTime
  active.get(lane)?.gain.setTargetAtTime(0, start, .004)
  const bus = context.createGain()
  bus.connect(context.destination)
  active.set(lane, bus)
  for (const [at, hz, ...shape] of cues[sound]) strike(context, bus, start, [at, hz * pitch, ...shape])
}

// The silent switch on an iPhone also mutes web audio. A song someone chose to
// play should still be heard, so ask for playback until the clip ends.
export function playAloud() {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (!session) return () => {}
  session.type = 'playback'
  return () => { session.type = 'auto' }
}

export function toggle() {
  enabled = !enabled
  changes.forEach(update=>update())
  try { localStorage.setItem('taptrum-muted', enabled ? 'no' : 'yes') } catch { /* Session only. */ }
  if (enabled) {
    unlock()
    play('join')
  } else {
    quiet()
  }
  return enabled
}
