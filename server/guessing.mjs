import { drawAliases } from './decks/sketch.mjs'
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

// A misspelling can earn a private hint, never a point or an answer leak.
// Include transposed neighbours as well as a single extra/missing letter.
function almostName(value, name) {
  if (name.length < 5 || value.length < 4 || Math.abs(value.length - name.length) > 1) return false
  let i = 0
  while (i < value.length && value[i] === name[i]) i++
  if (value.length < name.length) return value.slice(i) === name.slice(i + 1)
  if (name.length < value.length) return value.slice(i + 1) === name.slice(i)
  return value.slice(i + 1) === name.slice(i + 1) ||
    (value[i] === name[i + 1] && name[i] === value[i + 1] && value.slice(i + 2) === name.slice(i + 2))
}

// These would pass as a slip, but they are words of their own.
const lookalikes = ['desert', 'dessert', 'diner', 'dinner']
const squeezed = text => text.replace(/(.)\1+/gu, '$1')

// Swapped neighbours and a letter doubled by mistake still count in a long
// word. Any other slip could be a different word, like planet and plane.
function slipped(value, name) {
  if (name.length < 6 || value[0] !== name[0] || lookalikes.includes(value) || !almostName(value, name)) return false
  return value.length === name.length ? [...value].sort().join('') === [...name].sort().join('') :
    squeezed(value) === squeezed(name)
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

// Boat and boats are the same idea. Accents, case and hyphens don't count.
// Berry and cookie both end in y here, to match berries and cookies.
export function clueKey(text) {
  const key = phraseKey(text)
  const plural = key.length > 3 && /[^s]s$/.test(key)
  const one = !plural ? key : key.slice(0, /(?:x|z|ch|sh|ss)es$/.test(key) ? -2 : -1)
  return one.replace(/ie$/, 'y')
}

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
  const words = text.toLowerCase().split(/[\s-]+/).map(word => act.get(word) ?? word)
  const small = ['a', 'an', 'the', 'my', 'your', 'some']
  if (words.length > 1 && (words[0] === 'go' || words[0] === 'going') && act.has(text.toLowerCase().split(/\s+/).at(-1))) words.shift()
  const kept = words.filter((word, i) => !small.includes(word) || (i && i === words.length - 1))
  const phrase = kept.join(' ') || text
  return idea.get(phraseKey(phrase)) ?? idea.get(answerKey(phrase)) ?? phrase
}
export const sameIdea = (a, b) => sameAnswer(a, b) || sameAnswer(ideaOf(a), ideaOf(b))

export function phraseKey(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Default_Ignorable_Code_Point}]/gu, '')
    .replace(/^[^\p{L}\p{N}]*(?:a|an|the)[^\p{L}\p{N}]+(?=[\p{L}\p{N}])/u, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

// Who Am I? shows a clue for each quarter of the round. Some clues give a
// nickname, and copying it from the screen doesn't show that you know who it is.
function readFromClue(identity, value, left) {
  const shown = Math.max(1, Math.min(4, 4 - Math.floor(left * 4 - 0.001)))
  const words = text => ' ' + text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '
  return normalized(identity.name) !== value && identity.aliases.some(alias => normalized(alias) === value &&
    identity.clues.slice(0, shown).some(clue => words(clue).includes(words(alias.replace(/^the /i, '')))))
}

export function guessWord(room, player, text, points, left = 1) {
  const guess = cleanText(text, 60)
  check(guess, 'Enter a guess of up to 60 characters.')
  const value = normalized(guess)
  const { card } = room
  if (room.game === 'identity') {
    const identity = card.identities[player.id]
    if (readFromClue(identity, value, left)) return { correct: false, shown: true }
    const names = [identity.name, ...identity.aliases].map(normalized)
    const correct = names.includes(value) || names.some(name => slipped(value, name))
    if (correct) {
      if (!room.accuracyOnly) card.first ??= player.id
      player.answer = true
      player.gain = points + (card.first === player.id ? 300 : 0)
    }
    if (correct) return { correct }
    // "Jackson" isn't wrong for Michael Jackson, but it isn't enough either.
    const words = identity.name.split(/\s+/)
    const part = value.length > 2 && words.some((_, i) => i > 0 && normalized(words.slice(i).join(' ')) === value)
    return { correct, part, close: !part && names.some(name => almostName(value, name)) }
  }
  const key = normalized(card)
  const correct = sameWord(guess, card)
  // Show a near miss to nobody else, or it gives the word away.
  if (!correct && almostName(value, key)) return { correct, close: true }
  room.guesses.push({ id: player.id, text: correct ? '' : guess, correct })
  // The results list everyone who solved it, so let go of old misses first.
  if (room.guesses.length > 10) room.guesses.splice(Math.max(0, room.guesses.findIndex(g => !g.correct)), 1)
  if (correct) {
    player.answer = true
    player.gain = points
    room.players.find(p => p.id === room.drawer).gain += 500
  }
  return { correct }
}
