import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expandLists, noFindings, readQuery, rewrite, rewriteHas, split } from '../src/compat/css.ts'
import { mixColors, readColor } from '../src/compat/color.ts'

const everything = { is: true, has: true, container: true, viewport: true, mix: true, transforms: true, ratio: true, sides: true }
const run = (css, missing = everything) => {
  const found = noFindings()
  return { css: rewrite(css, missing, found), found }
}

test('lists of selectors are written out', () => {
  assert.deepEqual(expandLists('.a :is(.b,.c>d) .e'), ['.a .b .e', '.a .c>d .e'])
  assert.deepEqual(expandLists('.a:is(.b,.c):is(.d,.e)'), ['.a.b.d', '.a.b.e', '.a.c.d', '.a.c.e'])
  assert.deepEqual(expandLists('.a .x:is(button,.c)'), ['.a button.x', '.a .x.c'])
  assert.deepEqual(expandLists('.a:not(.b,.c)'), ['.a:not(.b):not(.c)'])
  assert.deepEqual(split('a:is(b,c),[d="e,f"],g', ','), ['a:is(b,c)', '[d="e,f"]', 'g'])
})

test(':has() becomes a mark on the right element', () => {
  const found = new Map()
  assert.equal(rewriteHas('.a .b:has(>.c:nth-child(3)) .d', found), '.a .b[data-has~="0"] .d')
  assert.equal(rewriteHas('.x:not(:has(.y,.z))', found), '.x:not([data-has~="1"])')
  assert.equal(rewriteHas('.a .b:has(>.c:nth-child(3))', found), '.a .b[data-has~="0"]')
  assert.equal(rewriteHas('.m:has(.n):has(.o)', found), '.m[data-has~="2"][data-has~="3"]')
  assert.deepEqual([...found.values()].map(({ within, args }) => [within, args]), [
    ['.a .b', ['>.c:nth-child(3)']], ['.x', ['.y', '.z']], ['.m', ['.n']], ['.m', ['.o']]])
})

test('container rules, units and names', () => {
  const { css, found } = run('.box{container:box/inline-size;color:red}@container box (width>=540px) and (width<=900px){.a,.b::before{font-size:clamp(1px,2.5cqi,3cqw)}}')
  assert.equal(css, '.box{color:red}.a[data-cq~="0"],.b[data-cq~="0"]::before{font-size:clamp(1px,calc(2.5*var(--cqi,1vw)),calc(3*var(--cqi,1vw)))}')
  assert.deepEqual([...found.containers.values()], [{ selector: '.box', name: 'box' }])
  assert.deepEqual([...found.queries.values()], [{ name: 'box', min: 540, max: 900, id: 0 }])
  assert.deepEqual(readQuery('@container (max-width:300px)'), { name: '', min: 0, max: 300 })
  assert.equal(readQuery('@container style(--a:b)'), undefined)
})

test('newer screen units', () => {
  assert.equal(run('.a{gap:clamp(1px,2.5dvh,9px);height:10svh}').css, '.a{gap:clamp(1px,2.5vh,9px);height:10vh}')
})

test('mixed colors and single transforms', () => {
  const { css, found } = run('.a:hover::after{background:linear-gradient(color-mix(in srgb,var(--x) 20%,#000),red);translate:-50% 10px}')
  assert.equal(css, '.a:hover::after{background:linear-gradient(var(--mix-0,transparent),red);transform:translate(-50%,10px)}')
  assert.deepEqual([...found.mixes.values()], [{ selector: '.a', id: 0, first: 'var(--x)', share: 0.2, second: '#000' }])
  assert.deepEqual(mixColors(readColor('#ff0000'), 0.25, readColor('white')), [255, 191, 191, 1])
  assert.deepEqual(mixColors(readColor('#fa0'), 0.1, readColor('transparent')), [255, 170, 0, 0.1])
  assert.deepEqual(readColor('rgba(1, 2, 3, .5)'), [1, 2, 3, 0.5])
})

test('a browser that lacks nothing gets the same rules back', () => {
  const none = { is: false, has: false, container: false, viewport: false, mix: false, transforms: false, ratio: false, sides: false }
  const css = '@font-face{font-family:"A;}b";src:url(/a.woff2)}@media (min-width:1px){.a:is(.b,.c):has(.d){color:color-mix(in srgb,red 5%,blue)}}@keyframes x{0%{scale:1}}.e{content:"}";width:1cqi}'
  assert.equal(run(css, none).css, css)
})

test('two-sided spacing and fixed proportions', () => {
  assert.equal(run('.a{inset:0 calc(2 * var(--b)) auto;margin-block:var(--c)}').css,
    '.a{top:0;right:calc(2 * var(--b));bottom:auto;left:calc(2 * var(--b));margin-block-start:var(--c);margin-block-end:var(--c)}')
  assert.deepEqual([...run('.a::before,.b{aspect-ratio:3/2}').found.ratios.values()], [{ selector: '.a,.b', value: '3/2' }])
  // A shape meant for one screen size must not replace the usual one everywhere.
  assert.deepEqual([...run('.a{aspect-ratio:2}@media(max-height:500px){.a{aspect-ratio:4}}').found.ratios.values()],
    [{ selector: '.a', value: '2' }, { selector: '.a', value: '4', media: ['(max-height:500px)'] }])
})
