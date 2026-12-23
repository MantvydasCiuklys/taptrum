// Run npm run test:e2e to build the app, start it and exercise three separate devices.
// Set APP_URL to test an app that is already running instead.
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
import { decks } from '../server/deal.mjs'
import { launchBrowser, startApp } from './browser.mjs'

const app = process.env.APP_URL ? undefined : await startApp()
const url = process.env.APP_URL || app.url
const browser = await launchBrowser()
const errors = []
const button = (view, name) => view.getByRole('button', { name, exact: true })
async function visit(view, address) {
  const response = await view.goto(address, { waitUntil: 'networkidle' })
  assert.equal(response.status(), 200, address + ' returned HTTP ' + response.status())
}

// browser.newPage creates a fresh browser context with independent session storage.
async function device(width, height, mobile = true) {
  const view = await browser.newPage({
    viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce',
  })
  view.on('pageerror', error => { console.error(error); errors.push(error.message) })
  view.setDefaultTimeout(7500)
  return view
}

// Match the whole label, because one answer can contain another.
const choice = (view, text) => view.locator('.choice')
  .filter({ has: view.locator('.choice-label').getByText(text, { exact: true }) })

async function join(phone, name, avatar) {
  await phone.getByLabel('Your name').fill(name)
  await button(phone, avatar).tap()
  await button(phone, 'Join game').tap()
  await button(phone, 'Leave room').waitFor()
}

// The first round waits until the group has read the rules.
async function begin(host) {
  await button(host, 'Start game').click()
  await button(host, 'Start now').click()
}

async function startNextGame(host, title, code) {
  await button(host, 'Change game').click()
  await button(host, 'Choose ' + title).first().click()
  assert.equal((await host.locator('.code').textContent()).trim(), code)
  await begin(host)
}

async function waitForInk(view, x = 0.5) {
  await view.waitForFunction(x => {
    const canvas = document.querySelector('canvas[aria-label="Live drawing"]')
    if (!canvas) return false
    const pixel = canvas.getContext('2d').getImageData(canvas.width * x, canvas.height / 2, 1, 1).data
    return pixel[3] === 255 && pixel[0] < 100
  }, x)
}

try {
  // A guest who opens the app during an update gets the page, then no script.
  const early = await device(390, 844)
  let missed = 0
  await early.route(/\/assets\/index-.*\.js/, route => missed++ ? route.continue() : route.abort())
  await early.goto(url, { waitUntil: 'commit' })
  await button(early, 'Join room').waitFor()
  assert.equal(missed, 2)
  await early.close()
  console.log('Recovered from a script that failed to load')

  const [host, first, second] = await Promise.all([
    device(1280, 720, false), device(390, 844), device(360, 740),
  ])
  await visit(host, url)
  await button(host, 'Host Trivia Rush').click()

  // Scan the rendered QR, including the actual host screen's sizing and contrast.
  const qr = PNG.sync.read(await host.locator('.qr-code').screenshot())
  const scan = jsQR(new Uint8ClampedArray(qr.data), qr.width, qr.height)
  assert.ok(scan, 'Could not decode the QR on the host screen')
  const code = (await host.locator('.code').textContent()).trim()
  assert.match(code, /^[A-Z]{4}$/)
  assert.equal(new URL(scan.data).searchParams.get('join'), code)
  assert.ok(await button(host, 'Start game').isDisabled())
  await Promise.all([visit(first, scan.data), visit(second, url)])
  // A scanned link already names its room. Only a manual join asks for the code.
  await first.getByRole('heading', { name: 'Join room ' + code }).waitFor()
  await button(second, 'Join room').tap()
  await second.getByLabel('Room code').fill(code.toLowerCase())
  await Promise.all([join(first, 'Luna', 'Bolt'), join(second, 'Milo', 'Orbit')])
  await host.getByText('Luna', { exact: true }).waitFor()
  await host.getByText('Milo', { exact: true }).waitFor()
  console.log('Both phones joined via QR and manual code')

  await begin(host)
  for (let round = 1; round <= 7; round++) {
    await first.locator('.choice:enabled').first().waitFor()
    const questionText = await first.locator('.question h1').textContent()
    const card = decks.quiz.find(entry => questionText === entry.question)
    assert.ok(card, 'Expected a trivia prompt')
    await Promise.all([
      choice(first, card.choices[card.correct]).tap(),
      choice(second, card.choices[(card.correct + 1) % 4]).tap(),
    ])
    await host.getByText(card.fact).waitFor()
    await button(host, round === 7 ? 'See results' : 'Next round').click()
  }
  await host.getByText('Luna wins!').waitFor()
  await first.getByText('You win!').waitFor()
  await button(host, 'Back to lobby').click()
  console.log('Completed all seven trivia rounds and returned to the lobby')

  await startNextGame(host, 'Sketch It', code)
  await Promise.all([first, second].map(phone => phone.locator('canvas').waitFor()))
  const [artist, guesser] = await first.locator('[data-word]').isVisible() ? [first, second] : [second, first]
  const word = (await artist.locator('[data-word]').textContent()).trim()
  assert.ok(word)
  assert.equal(await guesser.locator('[data-word]').count(), 0)
  const swatches = await artist.locator('.sketch-colors span').evaluateAll(nodes =>
    nodes.map(node => node.getBoundingClientRect().width))
  assert.ok(swatches.length === 7 && swatches.every(width => width >= 24), 'All drawing colors must be visible')
  const canvas = artist.getByLabel('Draw here')
  await canvas.tap()
  await Promise.all([waitForInk(host), waitForInk(guesser)])
  // A line also exercises incremental coordinates after the initial touch.
  const { x, y, width, height } = await canvas.boundingBox()
  await artist.mouse.move(x + width * 0.3, y + height / 2)
  await artist.mouse.down()
  await artist.mouse.move(x + width * 0.7, y + height / 2, { steps: 12 })
  await artist.mouse.up()
  await waitForInk(host, 0.65)
  await guesser.reload()
  await waitForInk(guesser, 0.65)
  const input = guesser.getByPlaceholder('Type your guess')
  await input.fill('spinning turnip')
  await input.press('Enter')
  await host.getByText('spinning turnip').waitFor()
  await input.fill(word)
  await input.press('Enter')
  await host.getByRole('button', { name: /^Next: / }).waitFor()
  await guesser.getByText('You’re up next').waitFor()
  await button(host, 'Back to lobby').click()
  await button(host.getByRole('dialog'), 'Back to lobby').click()
  console.log('Verified touch drawing, synchronized pixels, reconnection and guess checking')

  // Voting needs a third player, who can arrive between games.
  const third = await device(412, 915)
  await visit(third, scan.data)
  await join(third, 'Kai', 'Flame')
  await startNextGame(host, 'Most Likely', code)
  await Promise.all([first, second, third].map(phone => phone.locator('.vote').filter({ hasText: 'Luna' }).tap()))
  await host.getByText('Everyone who picked Luna scores 500.').waitFor()
  assert.deepEqual(await host.locator('.score').allTextContents(), ['500', '500', '500'])
  await button(host, 'End room').click()
  await button(host.getByRole('dialog'), 'End room').click()
  await Promise.all([host, first, second, third].map(view => button(view, 'Join room').waitFor()))
  assert.deepEqual(errors, [])
  console.log('Verified voting, reveal and room closure on all devices')
} finally {
  await browser.close()
  app?.stop()
}
