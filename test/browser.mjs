import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

// Use the browser this computer already has. CHROMIUM picks a specific one.
export function launchBrowser() {
  const executablePath = process.env.CHROMIUM ?? ['/usr/bin/chromium'].find(path => existsSync(path))
  return chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
}

async function freePort() {
  const probe = createServer()
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve))
  const { port } = /** @type {import('node:net').AddressInfo} */ (probe.address())
  await new Promise(resolve => probe.close(resolve))
  return port
}

// Serve the finished build on a free port, so a running dev server isn't disturbed.
export async function startApp() {
  const url = 'http://localhost:' + await freePort()
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server/start.mjs', import.meta.url))], {
    // The phones run on this computer too, so the QR code works without a network.
    env: { ...process.env, PORT: new URL(url).port, JOIN_ORIGIN: url }, stdio: ['ignore', 'ignore', 'inherit'],
  })
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline && child.exitCode === null) {
    const ready = await fetch(url + '/healthz').then(response => response.ok, () => false)
    if (ready) return { url, stop: () => child.kill() }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  child.kill()
  throw new Error('Taptrum did not start. Run npm run build first.')
}
