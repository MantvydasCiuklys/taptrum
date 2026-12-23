import assert from 'node:assert/strict'
import { test } from 'node:test'
import { outline, paint, settle, tip } from '../src/ink.ts'

// Record where the pen goes.
function recorder() {
  const calls = []
  const log = name => (...args) => { calls.push([name, ...args.map(n => Math.round(n * 100) / 100)]) }
  return { calls, beginPath() {}, stroke() {}, fill() {}, ...Object.fromEntries(['moveTo', 'lineTo', 'quadraticCurveTo', 'arc'].map(name => [name, log(name)])) }
}
const pen = points => ({ color: '#221936', size: 11, points })
const drawn = calls => calls.filter(([name]) => name !== 'moveTo')
const circle = Array.from({ length: 13 }, (_, i) => [400 + 100 * Math.cos(i * Math.PI / 6), 250 + 100 * Math.sin(i * Math.PI / 6)])

test('a quick circle is curved, and corners somebody drew stay sharp', () => {
  const round = recorder()
  paint(round, pen(circle))
  assert.equal(round.calls.filter(([name]) => name === 'quadraticCurveTo').length, circle.length - 2)
  const square = recorder()
  paint(square, pen([[0, 0], [100, 0], [100, 100], [0, 100]]))
  assert.ok(square.calls.some(call => call.join() === 'lineTo,100,0') && square.calls.some(call => call.join() === 'lineTo,100,100'))
  assert.ok(!square.calls.some(([name]) => name === 'quadraticCurveTo'))
})

test('a stroke that arrives in pieces ends up the same as a finished one', () => {
  const whole = recorder(), live = recorder()
  paint(whole, pen(circle))
  const stroke = pen([circle[0]])
  for (const batch of [circle.slice(1, 2), circle.slice(2, 7), circle.slice(7, 8), circle.slice(8)]) {
    const from = stroke.points.length - 1
    stroke.points.push(...batch)
    settle(live, stroke, from)
  }
  tip(live, stroke)
  assert.deepEqual(drawn(live.calls), drawn(whole.calls))
})

test('a drawing inside a scene follows the same line', () => {
  assert.equal(outline([[0, 0], [100, 0], [100, 100]]), 'M0 0L100 0L100 50M100 50L100 100')
  assert.match(outline(circle), /^M[\d. ]+Q/)
})

test('a tap leaves a dot', () => {
  const dot = recorder()
  paint(dot, pen([[20, 30]]))
  assert.deepEqual(dot.calls.map(([name]) => name), ['arc'])
})
