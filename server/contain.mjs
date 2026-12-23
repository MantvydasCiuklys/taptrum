import { InvalidAction, TryLater } from './validation.mjs'

export const apology = 'Something went wrong. Please try again.'

// Name the game, the moment and the line of code. Leave out the error's own
// message, because Node can quote a secret word or an answer in it.
export function report(error, label, room) {
  const where = [label, room?.game, room?.phase, room?.card?.stage].filter(Boolean).join(' · ')
  const frames = String(error?.stack ?? '').split('\n').filter(line => /^\s+at .*:\d+:\d+\)?$/.test(line))
  console.error(['Unexpected error: ' + where, error?.name ?? typeof error, ...frames].join('\n'))
}

// The same for a screen that a browser couldn't draw. Anyone can send this, so
// keep only what looks like an error type and places in our own files.
export function reportScreen(data, room) {
  const where = [room.game, room.phase, room.card?.stage].filter(Boolean).join(' · ')
  const name = typeof data?.name === 'string' && /^\w{1,40}$/.test(data.name) ? data.name : 'Error'
  const lines = Array.isArray(data?.lines) ? data.lines : []
  const frames = lines.slice(0, 5).filter(line => typeof line === 'string' && /^[\w.-]{1,80}:\d{1,7}:\d{1,7}$/.test(line))
  console.error(['Broken screen: ' + where, name, ...frames.map(line => '    at ' + line)].join('\n'))
}

/**
 * Every room shares one process, so an error that escapes a socket event or a
 * timer would end all of them. Refused moves go back to the player. Anything
 * else is reported, and the room repairs itself.
 *
 * @param {string} label
 * @param {{ recover?: () => void } | undefined | (() => any)} room Pass a function if the event itself can choose the room.
 * @param {() => any} run
 * @param {(reply: { ok: false, error: string, retry?: true }) => void} [refuse] Omit for timers, where nobody is waiting for a reply.
 */
export function guard(label, room, run, refuse) {
  try {
    return run()
  } catch (error) {
    if (refuse && error instanceof InvalidAction) {
      return refuse({ ok: false, error: error.message, ...(error instanceof TryLater ? { retry: true } : {}) })
    }
    const affected = typeof room === 'function' ? room() : room
    report(error, label, affected)
    refuse?.({ ok: false, error: apology, retry: true })
    affected?.recover?.()
  }
}
