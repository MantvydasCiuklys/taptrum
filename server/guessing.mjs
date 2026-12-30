import { almostName, identityForms, identityKey, slipped } from '../shared/identityGuess.mjs'
import { clueKey, phraseKey } from '../shared/clues.mjs'
import { clueAdjustment } from './identity.mjs'
import { drawAliases } from './decks/sketch.mjs'
import { extraSpellings } from './decks/sketch-more.mjs'
import { doing, ideas } from './decks/same-idea.mjs'
import { wordAliases } from './decks/word-aliases.mjs'
import { check, cleanText } from './validation.mjs'

const aliases = {
  ...drawAliases,
  rabbit: ['bunny'], turtle: ['tortoise'], burger: ['hamburger', 'cheeseburger'],
  donut: ['doughnut'], grapes: ['grape'], cherries: ['cherry'], icecream: ['icecreamcone'],
  lightning: ['lightningbolt'], tornado: ['twister'], airplane: ['aeroplane', 'plane'],
  rocket: ['rocketship'], bicycle: ['bike'], helicopter: ['chopper'], truck: ['lorry'],
  drum: ['drums'], microphone: ['mic'], dice: ['die'], shirt: ['tshirt'], watch: ['wristwatch'],
  cup: ['mug'], phone: ['telephone', 'smartphone', 'cellphone', 'mobilephone'],
  television: ['tv'], backpack: ['rucksack'],
  ladybug: ['ladybird', 'ladybeetle'], firefly: ['lightningbug'], hippo: ['hippopotamus'], rhino: ['rhinoceros'],
  starfish: ['seastar'], stingray: ['ray'], dinosaur: ['dino', 'trex', 'tyrannosaurus'],
  clover: ['fourleafclover', 'shamrock'], palmtree: ['palm'], beehive: ['hive'],
  wave: ['oceanwave'], well: ['wishingwell'], kiwi: ['kiwifruit'],
  corn: ['maize', 'cornonthecob'], pancakes: ['pancake'], noodles: ['noodle', 'spaghetti'],
  lollipop: ['lolly', 'sucker'], chocolate: ['chocolatebar', 'barofchocolate'], peanut: ['peanuts'],
  popsicle: ['icelolly', 'icepop'], soda: ['sodacan', 'softdrink', 'pop'],
  kettle: ['teakettle'], fridge: ['refrigerator'], fryingpan: ['pan', 'skillet'],
  bathtub: ['bath', 'tub'], sofa: ['couch'], lightbulb: ['bulb'], flashlight: ['torch'],
  laptop: ['computer', 'laptopcomputer'], headphones: ['headset'], earring: ['earrings'],
  mitten: ['mitt', 'mittens'], tie: ['necktie'], zipper: ['zip'], cane: ['walkingstick'],
  tooth: ['teeth'], mustache: ['moustache'], braid: ['plait'], taxi: ['cab', 'taxicab'],
  skis: ['ski'], trafficlight: ['trafficlights', 'stoplight'], wheel: ['tire', 'tyre'],
  astronaut: ['spaceman'], chef: ['cook'], ballerina: ['balletdancer'], firefighter: ['fireman'],
  bowlingpin: ['bowlingpins'], golfclub: ['putter'], swing: ['swings', 'swingset'],
  seesaw: ['teetertotter'], puzzle: ['jigsaw', 'jigsawpuzzle', 'puzzlepiece'],
}
// Letters that don't split into a plain letter and an accent.
const plain = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th' }
function normalized(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[łøđðıßæœþ]/gu, letter => plain[letter]).replace(/^(?:a|an|the) /, '').replace(/[^\p{L}\p{N}]/gu, '')
}

const isName = (value, key) => value === key || (Object.hasOwn(aliases, key) && aliases[key].includes(value))
const plural = (one, many) => many === one + 's' || many === one + 'es' || (one.endsWith('y') && many === one.slice(0, -1) + 'ies')

export function sameWord(guess, word) {
  const value = normalized(guess)
  const key = normalized(word)
  return !!value && (isName(value, key) || plural(value, key) || plural(key, value) || slipped(value, key))
}

// No Echo's guesser and a caught imposter get one try and no hint, so other names
// for the word count too. Elsewhere tree and Christmas tree are different answers.
export function solvesWord(guess, word) {
  const key = normalized(word)
  const names = Object.hasOwn(wordAliases, key) ? wordAliases[key] : []
  return [word, ...names].some(name => sameWord(guess, name))
}

// A writer in No Echo already knows the answer. Their phone can flag
// accepted alternatives without receiving dictionaries for other words.
export function alternateAnswers(word) {
  const key = normalized(word)
  const names = Object.hasOwn(wordAliases, key) ? wordAliases[key] : []
  const choices = [key, ...names].flatMap(name => Object.hasOwn(aliases, name) ? [name, ...aliases[name]] : [name])
  return [...new Set(choices)].filter(name => name !== key)
}

export { clueKey, phraseKey }

const spellings = { gray: 'grey', mum: 'mom', pyjamas: 'pajamas', colour: 'color', favourite: 'favorite' }
const numbers = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
function answerKey(text) {
  const key = phraseKey(text)
  if (/^\d{1,2}$/.test(key)) return numbers[key] ?? key
  return Object.hasOwn(spellings, key) ? spellings[key] : clueKey(text)
}

// A slip in a number is a different number.
const digits = text => text.replace(/\D/g, '')

/** Whether two players meant the same answer, whoever wrote theirs first. */
export const sameAnswer = (a, b) => answerKey(a) === answerKey(b) ||
  (digits(a) === digits(b) && (sameWord(a, b) || sameWord(b, a)))

// In Sync asks who thought alike, so mom and mother agree, and so do “swim”
// and “going swimming”. Other games need the exact word.
const idea = new Map(ideas.flatMap(row => row.map(word => [word, row[0]])))
const act = new Map(doing.flatMap(verb => {
  const base = verb.replace(/e$/, '')
  return [base + 'ing', base + base.at(-1) + 'ing'].map(word => [word, verb])
}))
function ideaOf(text) {
  // Compare actions before dropping separators. A final exclamation mark
  // shouldn't stop “going swimming!” from matching “swim”.
  const tokens = text.toLowerCase().split(/[^\p{L}\p{M}\p{N}'’]+/u).filter(Boolean)
  const words = tokens.map(word => act.get(word) ?? word)
  const small = ['a', 'an', 'the', 'my', 'your', 'some']
  if (words.length > 1 && (words[0] === 'go' || words[0] === 'going')) {
    if (act.has(tokens[1])) words.shift()
    else if (words[1] === 'for' || words[1] === 'to') words[0] = 'go'
  }
  const kept = words.filter((word, i) => !small.includes(word) || (i && i === words.length - 1))
  const phrase = kept.join(' ') || text
  return idea.get(phraseKey(phrase)) ?? idea.get(answerKey(phrase)) ?? phrase
}
export const sameIdea = (a, b) => sameAnswer(a, b) || sameAnswer(ideaOf(a), ideaOf(b))

// Nicknames a player could read directly from their clues should prompt
// for the full name. Include paid early clues as well as the timed hints.
function readFromClue(identity, value, left, opened) {
  const shown = Math.max(opened, Math.min(4, 4 - Math.floor(left * 4 - 0.001)))
  const words = text => ' ' + text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '
  return identityKey(identity.name) !== value && identity.aliases.some(alias => identityKey(alias) === value &&
    identity.clues.slice(0, shown).some(clue => words(clue).includes(words(alias.replace(/^the /i, '')))))
}

// Drawing aliases are deliberately more generous than a one-try word
// game. "Planes" still describes the same sketch as "plane".
const sketchPlural = word => /[^aeiou]y$/.test(word) ? word.slice(0, -1) + 'ies'
  : word + (/(?:s|x|z|ch|sh)$/.test(word) ? 'es' : 's')
const connectors = new Set(['a', 'an', 'the', 'or', 'and', 'on', 'in', 'at', 'by', 'to', 'of', 'for', 'from', 'with', 'is', 'my', 'your'])
const sketchWords = text => (text.normalize('NFKD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? []).map(normalized)

// Whole words only. "Hot air" is part of "hot air balloon", but
// spotting "cat" inside "catch" should reveal nothing.
function includesPhrase(words, phrases) {
  const limit = Math.max(0, ...phrases.map(value => value.length))
  const wanted = new Set(phrases)
  for (let i = 0; i < words.length; i++) {
    let value = ''
    for (let j = i; j < words.length && value.length < limit; j++) {
      value += words[j]
      if (wanted.has(value)) return true
    }
  }
  return false
}

function privateSketchMiss(guess, value, card, names) {
  const words = sketchWords(card)
  const parts = words.length > 1 ? words.filter(word => !connectors.has(word)) : []
  if (value && !connectors.has(value) && parts.some(part =>
    (value.includes(part) && includesPhrase(words, [value])) ||
    sketchPlural(part) === value || sketchPlural(value) === part)) {
    return { correct: false, part: true }
  }
  if (names.some(name => almostName(value, name))) return { correct: false, close: true }
  // Never put an answer inside a longer sentence into the public feed.
  // Give no extra hint for a list of guesses.
  if (!names[0]) return guess.includes(card) ? { correct: false } : undefined
  const privateWords = [...names, ...parts]
  // A plural prompt can also be solved in the singular.
  const key = names[0]
  if (key.endsWith('s')) privateWords.push(key.slice(0, -1))
  if (key.endsWith('es')) privateWords.push(key.slice(0, -2))
  if (key.endsWith('ies')) privateWords.push(key.slice(0, -3) + 'y')
  if (includesPhrase(sketchWords(guess), [...privateWords, ...privateWords.map(sketchPlural)])) {
    return { correct: false }
  }
}

export function guessWord(room, player, text, points, left = 1) {
  const guess = cleanText(text, 60)
  check(guess, 'Enter a guess of up to 60 characters.')
  const value = normalized(guess)
  const { card } = room
  if (room.game === 'identity') {
    const identity = card.identities[player.id]
    check(identity && player.token !== null, 'Wait for the next round.')
    const forms = identityForms(guess)
    check(forms.length > 0, 'Enter a name.')
    const names = [identity.name, ...identity.aliases].map(identityKey).filter(Boolean)
    const matched = names.find(name => forms.includes(name)) ?? names.find(name => forms.some(form => slipped(form, name)))
    if (matched && readFromClue(identity, matched, left, card.hints?.[player.id]?.opened ?? 0)) {
      return { correct: false, shown: true }
    }
    const correct = !!matched
    if (correct) {
      if (!room.accuracyOnly) card.first ??= player.id
      player.answer = true
      player.gain = points + (card.first === player.id ? 300 : 0) + clueAdjustment(room, player.id)
    }
    if (correct) return { correct }
    // "Jackson" isn't wrong for Michael Jackson, but it isn't enough either.
    const words = identity.name.split(/\s+/)
    const part = forms.some(form => form.length > 2 && words.some((_, i) => i > 0 && identityKey(words.slice(i).join(' ')) === form))
    return { correct, part, close: !part && names.some(name => forms.some(form => almostName(form, name))) }
  }
  check(card?.stage !== 'chooseWord', 'Wait for the artist to pick a word.')
  const key = normalized(card)
  // A drawing of “crying” can be guessed with “tears”. Keep these broader
  // clues out of exact-answer rounds, particularly close-word Imposter.
  const variants = [...(Object.hasOwn(aliases, key) ? aliases[key] : []),
    ...(Object.hasOwn(extraSpellings, key) ? extraSpellings[key] : [])]
  const correct = key ? sameWord(guess, card) ||
    variants.some(name => value === name || sketchPlural(name) === value || slipped(value, name)) : guess === card
  if (!correct) {
    const hint = privateSketchMiss(guess, value, card, [key, ...variants])
    if (hint) return hint
  }
  room.guesses.push({ id: player.id, text: correct || room.family ? '' : guess, correct })
  // The results list everyone who solved it, so let go of old misses first.
  if (room.guesses.length > 10) {
    const miss = room.guesses.findIndex(g => !g.correct)
    if (miss >= 0) room.guesses.splice(miss, 1)
  }
  if (correct) {
    player.answer = true
    player.gain = points
    room.players.find(p => p.id === room.drawer).gain += 500
  }
  return { correct }
}
