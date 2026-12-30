// npm runs this after an install. Railway builds from a copy without Git, so do nothing there.
// Copy the hook instead of pointing Git at a tracked folder. Otherwise checking out
// somebody's branch could run a hook that they added.
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const git = (...args) => spawnSync('git', args, { encoding: 'utf8' }).stdout?.trim()
// Respect a hook or hooks folder that is already set up.
if (existsSync('.git') && !git('config', 'core.hooksPath')) {
  const hook = git('rev-parse', '--git-path', 'hooks/pre-push')
  if (hook && !existsSync(hook)) {
    mkdirSync(dirname(hook), { recursive: true })
    copyFileSync('scripts/pre-push', hook)
    chmodSync(hook, 0o755)
  }
}
