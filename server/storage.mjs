import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { guard, report } from './contain.mjs'
import { openStore } from './store.mjs'

// Railway sets the mount path when a volume is attached. Without a folder,
// or with one that can't be opened, everything except saved groups still works.
export const dataFolder = env => env.DATA_DIR || env.RAILWAY_VOLUME_MOUNT_PATH

export function openGroups(env) {
  const folder = dataFolder(env)
  if (!folder) return null
  try {
    mkdirSync(folder, { recursive: true })
    const store = openStore(join(folder, 'taptrum.db'))
    const prune = () => guard('group cleanup', undefined, () => store.prune())
    prune()
    setInterval(prune, 24 * 60 * 60_000).unref()
    return store
  } catch (error) {
    report(error, 'opening storage')
    return null
  }
}
