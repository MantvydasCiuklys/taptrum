import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { build } from 'vite'
import { privateMode, privateServer } from '../server/private.mjs'

const locked = { RAILWAY_PRIVATE_MODE:'true', VITE_CLERK_ENVIRONMENT:'production' }

test('only explicit production can enable private mode', () => {
  assert.equal(privateMode({}), false)
  assert.equal(privateMode({RAILWAY_PRIVATE_MODE:'false'}), false)
  assert.equal(privateMode(locked), true)
  for (const stage of [undefined, 'development', 'test']) {
    assert.throws(() => privateMode({...locked, VITE_CLERK_ENVIRONMENT:stage}), /RAILWAY_PRIVATE_MODE/)
  }
  for (const flag of ['', '1', 'TRUE', 'yes', ' false']) {
    assert.throws(() => privateMode({...locked, RAILWAY_PRIVATE_MODE:flag}), /RAILWAY_PRIVATE_MODE/)
  }
})

test('a private build emits only the inert marker without needing Clerk settings', async t => {
  const original = process.env
  t.after(() => { process.env = original })
  process.env = {...original, ...locked, VITE_ACCOUNTS_ENABLED:'true',
    VITE_CLERK_ALLOWED_ORIGINS:'', VITE_CLERK_PUBLISHABLE_KEY:''}
  const result = await build({logLevel:'error', build:{write:false}})
  assert.equal(result.output.length, 1)
  assert.equal(result.output[0].fileName, 'private.html')
  assert.doesNotMatch(result.output[0].source, /<script|clerk|assets/i)
})

test('private mode serves only GET /healthz and never attaches game sockets', async t => {
  const server = privateServer()
  t.after(() => server.close())
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  assert.equal(server.listenerCount('upgrade'), 0)
  const base = 'http://127.0.0.1:' + server.address().port
  const health = await fetch(base + '/healthz')
  assert.equal(health.status, 200)
  assert.equal(health.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await health.json(), {ok:true, private:true})
  for (const path of ['/', '/private.html', '/assets/main.js', '/socket.io/?transport=polling', '/join-origin', '/healthz']) {
    const response = await fetch(base + path, {method:path === '/healthz' ? 'POST' : 'GET'})
    assert.equal(response.status, 503)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    await response.body.cancel()
  }
})
