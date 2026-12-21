import assert from 'node:assert/strict'
import {test} from 'node:test'
import {clerkOrigin} from '../scripts/clerk-config.mjs'

const key = (tier, host) => 'pk_' + tier + '_' + Buffer.from(host + '$').toString('base64url')
const local = {
  VITE_ACCOUNTS_ENABLED:'true',
  VITE_CLERK_ENVIRONMENT:'development',
  VITE_CLERK_ALLOWED_ORIGINS:'http://localhost:5173',
  VITE_CLERK_PUBLISHABLE_KEY:key('test','synthetic-taptrum.clerk.accounts.dev'),
}
const testSite = {
  ...local,
  VITE_CLERK_ENVIRONMENT:'test',
  VITE_CLERK_ALLOWED_ORIGINS:'https://taptrum-test.up.railway.app',
}
const production = {
  ...local,
  VITE_CLERK_ENVIRONMENT:'production',
  VITE_CLERK_ALLOWED_ORIGINS:'https://play.example.test',
  VITE_CLERK_PUBLISHABLE_KEY:key('live','clerk.play.example.test'),
}

test('guest and legacy builds have no explicit Clerk origin', () => {
  assert.equal(clerkOrigin({}), null)
  assert.equal(clerkOrigin({VITE_ACCOUNTS_ENABLED:'true'}), null)
  assert.equal(clerkOrigin({...local,VITE_ACCOUNTS_ENABLED:'false',VITE_CLERK_PUBLISHABLE_KEY:''}), null)
})

test('each explicit account environment pins one exact origin', () => {
  for (const settings of [local,testSite,production]) {
    assert.equal(clerkOrigin(settings), settings.VITE_CLERK_ALLOWED_ORIGINS)
    for (const invalid of ['',undefined,'*','https://*.example.test','https://a.example.test,https://b.example.test',
      'https://user@a.example.test','https://a.example.test/path',settings.VITE_CLERK_ALLOWED_ORIGINS+'/']) {
      assert.throws(()=>clerkOrigin({...settings,VITE_CLERK_ALLOWED_ORIGINS:invalid}))
    }
  }
  assert.throws(()=>clerkOrigin({...local,VITE_CLERK_ENVIRONMENT:'dev'}))
  assert.throws(()=>clerkOrigin({...testSite,VITE_CLERK_ENVIRONMENT:'development'}))
  assert.throws(()=>clerkOrigin({...testSite,VITE_CLERK_ALLOWED_ORIGINS:'http://test.example.test'}))
  assert.throws(()=>clerkOrigin({...testSite,VITE_CLERK_ALLOWED_ORIGINS:'https://127.0.0.1'}))
})

test('production must use its custom host and a matching live key', () => {
  for (const settings of [local,testSite]) {
    assert.throws(()=>clerkOrigin({...settings,VITE_CLERK_PUBLISHABLE_KEY:production.VITE_CLERK_PUBLISHABLE_KEY}))
    assert.throws(()=>clerkOrigin({...settings,VITE_CLERK_PUBLISHABLE_KEY:key('test','other.example.test')}))
  }
  for (const invalid of ['',undefined,local.VITE_CLERK_PUBLISHABLE_KEY,key('live','clerk.example.test'),
    key('live','synthetic-taptrum.clerk.accounts.dev'),production.VITE_CLERK_PUBLISHABLE_KEY+'!']) {
    assert.throws(()=>clerkOrigin({...production,VITE_CLERK_PUBLISHABLE_KEY:invalid}))
  }
  for (const host of ['taptrum-test.up.railway.app','example.clerk.accounts.dev','localhost']) {
    assert.throws(()=>clerkOrigin({...production,
      VITE_CLERK_ALLOWED_ORIGINS:'https://'+host,VITE_CLERK_PUBLISHABLE_KEY:key('live','clerk.'+host)}))
  }
})
