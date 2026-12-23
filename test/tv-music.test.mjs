import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setup } from './devices.mjs'

test('the host’s device works the music on a linked TV', async t => {
  const { host, device, join } = await setup(t, 'quiz')
  const guest = await join('Ari')
  const tv = device()
  const { code } = await tv.timeout(5000).emitWithAck('tv:open', { token: '' })
  assert.equal(host.view.music, undefined)
  const linked = await host.timeout(5000).emitWithAck('tv:pair', { code })
  assert.equal(linked.ok, true, linked.error)
  await host.wait(r => r.tvConnected && r.music === false)
  await host.send('music', { on: true })
  await tv.wait(r => r.music === true)
  await host.wait(r => r.music === true)
  assert.equal(guest.view.music, undefined)
  assert.equal((await guest.act('music', { on: false })).ok, false)
  assert.equal((await host.act('music', { on: 'yes' })).ok, false)
  // It can be changed while the game is paused, and in any round.
  await join('Bo')
  await host.send('start')
  await host.send('pause')
  await host.send('music', { on: false })
  await tv.wait(r => r.music === false)
})
