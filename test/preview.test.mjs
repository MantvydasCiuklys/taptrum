import assert from 'node:assert/strict'
import { test } from 'node:test'
import { previewHtml, previewVariant } from '../server/preview.mjs'

const page = Buffer.from('<head><meta property="og:title" content="Taptrum"><meta name="description" content="Host games"><title>Taptrum</title></head>')
const shown = (path, query) => previewHtml(page, previewVariant(path, new URLSearchParams(query))).toString()

test('a shared room link reads as an invitation and never holds the code', () => {
  const html = shown('/', 'join=WXYZ')
  assert.match(html, /og:title" content="You’re invited to a Taptrum game"/)
  assert.match(html, /noindex/)
  assert.doesNotMatch(html, /WXYZ/)
  assert.match(shown('/tv', ''), /og:title" content="Taptrum"/)
  assert.doesNotMatch(shown('/', ''), /noindex/)
})
