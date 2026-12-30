import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { report } from './contain.mjs'

const fileName = 'open-rooms.json'
// An older file belongs to an outage that outlasted every room's own limit.
const maxAge = 10 * 60_000

export function writeRooms(folder, rooms, savedAt = Date.now()) {
  mkdirSync(folder, { recursive: true })
  const file = join(folder, fileName)
  // Rename at the end, so the next process never reads half a file.
  writeFileSync(file + '.part', JSON.stringify({ savedAt, rooms }), { mode: 0o600 })
  renameSync(file + '.part', file)
}

// The file holds seats and unrevealed answers. Delete it before using it,
// which also stops a room that breaks startup from breaking it twice.
export function takeRooms(folder) {
  const file = join(folder, fileName)
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  } finally {
    rmSync(file, { force: true })
    rmSync(file + '.part', { force: true })
  }
  const { savedAt, rooms } = JSON.parse(text)
  return Date.now() - savedAt < maxAge ? { savedAt, rooms } : null
}

/**
 * Carry open rooms over a deployment. Railway sends SIGTERM to the old
 * process, and only then mounts its volume in the new one.
 *
 * Exit without closing the sockets first. Devices treat a dropped connection
 * as a brief outage and reclaim their seats, but leave a room that closes.
 */
export function bridgeRestarts(live, folder) {
  if (!folder) return
  try {
    const saved = takeRooms(folder)
    if (saved) {
      live.restore(saved.rooms, saved.savedAt)
      console.log('Reopened ' + live.rooms.size + ' of ' + saved.rooms.length + ' rooms saved at ' + new Date(saved.savedAt).toISOString())
    }
  } catch (error) {
    report(error, 'reopening rooms')
  }
  process.once('SIGTERM', () => {
    try {
      const rooms = live.save()
      if (rooms.length) writeRooms(folder, rooms)
      console.log('Saved ' + rooms.length + ' rooms at ' + new Date().toISOString())
    } catch (error) {
      report(error, 'saving rooms')
    }
    process.exit(0)
  })
}
