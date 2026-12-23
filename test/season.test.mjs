import test from 'node:test'
import assert from 'node:assert/strict'
import { decks, take, validTopics } from '../server/deal.mjs'
import { createRoom, playAction } from '../server/rooms.mjs'
import { games } from '../shared/games.mjs'
import { holidayGames, inHolidaySeason, midnightPhase } from '../src/season.ts'
import * as party from '../server/decks/winter-party.mjs'
import { partyDescribe, partyMime } from '../server/decks/party-cards.mjs'
import { holidayTopic } from '../server/decks/winter-holidays.mjs'

const cards = {
  likely: party.holidayLikely, punchline: party.holidayPunchlines, photo: party.holidayPhotos,
  mime: party.holidayMime, describe: party.holidayDescribe, echo: party.holidayDescribe.map(([word]) => word),
}

test('holiday cards stay out of the usual mix until the host picks them', () => {
  for (const [game, holiday] of Object.entries(cards)) {
    const festive = new Set(holiday)
    assert.ok(validTopics(game, [holidayTopic]), game)
    const usual = { game }
    // Far enough to empty the deck and start it again.
    for (let i = 0; i < decks[game].length + 20; i++) assert.ok(!festive.has(take(usual, 1)[0]), game)

    const chosen = { game, settings: { [game]: { topics: [holidayTopic] } } }
    const dealt = Array.from({ length: holiday.length }, () => take(chosen, 1)[0])
    assert.equal(new Set(dealt).size, holiday.length, game + ' deals every holiday card before a repeat')
    assert.ok(dealt.every(card => festive.has(card)), game)
    const last = dealt.slice(-10)
    assert.ok(!last.includes(take(chosen, 1)[0]), game + ' starts over without a recent card')
  }
})

test('cards added after the holiday cards still turn up in the usual mix', () => {
  for (const [game, last] of [['mime', partyMime.at(-1)], ['describe', partyDescribe.at(-1)], ['echo', partyDescribe.at(-1)[0]]]) {
    const usual = { game }
    const dealt = Array.from({ length: decks[game].length - 60 }, () => take(usual, 1)[0])
    assert.equal(decks[game].at(-1), last)
    assert.ok(dealt.includes(last), game)
  }
})

test('the library lists exactly the games with holiday cards', () => {
  const has = Object.keys(games).filter(game => validTopics(game, [holidayTopic]))
  assert.deepEqual([...holidayGames].sort(), has.sort())
  assert.ok(inHolidaySeason(new Date(2026, 11, 1)) && inHolidaySeason(new Date(2027, 0, 7)))
  assert.ok(!inHolidaySeason(new Date(2026, 10, 30)) && !inHolidaySeason(new Date(2027, 0, 8)))
})

test('the New Year countdown runs for the last half hour and a short greeting', () => {
  const at = (...time) => midnightPhase(new Date(...time))
  assert.equal(at(2026, 11, 31, 23, 29, 59), null)
  assert.deepEqual(at(2026, 11, 31, 23, 30, 0), { left: 1800, year: 2027 })
  assert.deepEqual(at(2026, 11, 31, 23, 59, 59, 400), { left: 1, year: 2027 })
  assert.deepEqual(at(2027, 0, 1, 0, 0, 0), { left: 0, year: 2027 })
  assert.equal(at(2027, 0, 1, 0, 0, 8), null)
  assert.equal(at(2026, 11, 30, 23, 59, 59), null)
})

test('a game picked from the holiday shelf starts with its holiday cards', () => {
  const room = createRoom('likely', undefined, [holidayTopic])
  assert.deepEqual(room.settings.likely.topics, [holidayTopic])
  playAction(room, room.host, { type: 'game', game: 'quiz', topics: [holidayTopic] })
  assert.equal(room.game, 'quiz')
  assert.deepEqual(room.settings.quiz.topics, [holidayTopic])
  playAction(room, room.host, { type: 'game', game: 'mime' })
  assert.equal(room.settings.mime, undefined)
  playAction(room, room.host, { type: 'queue', games: ['mime'] })
  playAction(room, room.host, { type: 'queue', games: ['mime', 'flip', 'draw'], topics: [holidayTopic] })
  assert.equal(room.settings.mime, undefined, 'a game that was already queued keeps its cards')
  assert.deepEqual(room.settings.flip.topics, [holidayTopic])
  assert.deepEqual(room.settings.draw.topics, [holidayTopic])
  assert.throws(() => createRoom('mosaic', undefined, [holidayTopic]), /topics/)
  assert.throws(() => createRoom('likely', undefined, 'nope'), /topics/)
})
