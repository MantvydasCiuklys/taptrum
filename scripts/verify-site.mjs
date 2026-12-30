import { readFile, stat } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'

const bundle = new URL('../dist/server/index.js', import.meta.url)
// Workers reject anything larger than 64 MiB before compression.
const { size } = await stat(bundle)
assert.ok(size <= 64 * 1024 ** 2, `The Worker is ${(size / 1024 ** 2).toFixed(1)} MiB. The limit is 64 MiB.`)
const { default: site } = await import(bundle.href)

const db = new DatabaseSync(':memory:')
db.exec(await readFile('dist/drizzle/0000_rooms.sql', 'utf8'))
const env = { DB: { prepare(sql) {
  const stmt=db.prepare(sql)
  return {bind(...args){return {async first(){return stmt.get(...args)}, async run(){return {meta:stmt.run(...args)}}}}}
}}}
const response = path=>site.fetch(new Request('https://localhost'+path),env)
const index=await (await response('/')).text()
assert.match(index,/<!doctype html>/i)
for(const [,asset] of index.matchAll(/(?:src|href)="(\/[^"]+)"/g))assert.equal((await response(asset)).status,200)
const act=async action=>(await site.fetch(new Request('https://localhost/api/room',{method:'POST',body:JSON.stringify({action})}),env)).json()
const host=await act({type:'create',game:'quiz'})
assert.equal(host.ack.ok,true)
const player=await act({type:'join',code:host.ack.code,name:'Bop',avatar:2})
assert.equal(player.state.players[0].name,'Bop')
db.close()
console.log(`Packaged shell, assets, migration and room creation passed at ${(size / 1024 ** 2).toFixed(1)} MiB.`)
