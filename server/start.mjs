import { existsSync } from 'node:fs'
import { privateMode, privateServer } from './private.mjs'

const locked = privateMode(process.env)
if (locked !== existsSync(new URL('../dist/private.html', import.meta.url))) {
  throw Error('RAILWAY_PRIVATE_MODE changed since the build. Rebuild before starting Taptrum.')
}

if (locked) {
  privateServer().listen(Number(process.env.PORT ?? 3000), '0.0.0.0')
} else {
  await import('./index.mjs')
}
