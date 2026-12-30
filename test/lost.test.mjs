import assert from 'node:assert/strict'
import test from 'node:test'
import { answerLost } from '../server/lost.mjs'

function ask(url, accept = 'text/html,*/*', method = 'GET') {
  const reply = {
    writeHead(status, headers) { return Object.assign(reply, { status, headers }) },
    end(body) { reply.body = body },
  }
  answerLost({ url, method, headers: { accept } }, reply)
  return reply
}

test('a room code typed after the address opens the join form', () => {
  for (const url of ['/gmhw', '/GMHW/']) {
    assert.equal(ask(url).status, 302)
    assert.equal(ask(url).headers.Location, '/?join=GMHW')
  }
})

test('other wrong addresses get a page with a way home', () => {
  const reply = ask('/some/page')
  assert.equal(reply.status, 404)
  assert.match(reply.body, /href="\/"/)
  assert.equal(ask('//').status, 404)
})

test('missing files get a plain 404', () => {
  for (const reply of [ask('/assets/old-chunk.js'), ask('/assets/old-chunk.js', '*/*'), ask('/gmhw', '*/*')]) {
    assert.equal(reply.status, 404)
    assert.equal(reply.body, 'Not found')
  }
})
