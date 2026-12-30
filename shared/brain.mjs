import { cleanText } from './input.mjs'

export const brainLimit = 20
export const brainHintPoints = 750

// Compare after removing accents, hyphens, possessives and regular plurals.
// Don't collapse entirely different words just because they share a stem.
function letters(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']s$/,'').replace(/[^\p{L}]/gu,'')
}

const irregular = new Map(Object.entries({
  mice:'mouse', geese:'goose', feet:'foot', teeth:'tooth', people:'person', children:'child',
  men:'man', women:'woman', oxen:'ox', cacti:'cactus', buses:'bus', species:'species',
  heroes:'hero', superheroes:'superhero', potatoes:'potato', tomatoes:'tomato', echoes:'echo',
  tornadoes:'tornado', volcanoes:'volcano', mangoes:'mango', mosquitoes:'mosquito',
  rhinoceroses:'rhinoceros', walruses:'walrus', octopuses:'octopus', octopi:'octopus',
  platypuses:'platypus', cactuses:'cactus', hippopotamuses:'hippopotamus', geniuses:'genius',
  circuses:'circus', minibuses:'minibus', choruses:'chorus', oases:'oasis', canvases:'canvas',
  cyclopes:'cyclops', cyclopses:'cyclops', emus:'emu', tiramisus:'tiramisu', tvs:'tv', avalanches:'avalanche',
  knives:'knife', wolves:'wolf', werewolves:'werewolf', elves:'elf', thieves:'thief',
  shelves:'shelf', scarves:'scarf', halves:'half', leaves:'leaf', calves:'calf', lives:'life',
  loaves:'loaf', hooves:'hoof', dwarves:'dwarf', wives:'wife', dice:'die',
}))

function key(text) {
  const word = letters(text)
  if (irregular.has(word)) return irregular.get(word)
  if (word.length <= 3 || /(?:ss|us|tennis|oasis|species|rhinoceros|cyclops|canvas)$/.test(word)) return word
  if (/(?:cookie|brownie|hoodie|smoothie|movie|zombie|genie|rookie|selfie|magpie|beanie|bowtie|mousse|mustache|moustache)s$/.test(word)) return word.slice(0,-1)
  if (/[^aeiou]ies$/.test(word) && word.length > 4) return word.slice(0,-3)+'y'
  if (/(?:ss|x|zz|ch|sh)es$/.test(word)) return word.slice(0,-2)
  return word.replace(/s$/,'')
}

export function brainClue(raw, word, aliases = []) {
  const text = cleanText(raw, brainLimit)
  if (!text || !/^\p{L}[\p{L}\p{M}]*([’'-]\p{L}[\p{L}\p{M}]*)?$/u.test(text) || [...letters(text)].length < 2)
    return { error:'Use one word with at least two letters.' }
  const clue = letters(text)
  for (const target of [word, ...aliases]) {
    const answer = letters(target)
    if (key(target) === key(text) || clue.startsWith(answer) || clue.endsWith(answer) ||
        (answer.length >= 4 && clue.includes(answer)))
      return { error:'Keep the secret word out of your clue.' }
  }
  return { text }
}

export function brainGuess(raw) {
  const text = cleanText(raw, brainLimit)
  return text && letters(text) ? text : ''
}

export function brainHit(guess, word, aliases = []) {
  if (!guess) return false
  return [word, ...aliases].some(answer => key(guess) === key(answer))
}

export function mergeClues(entries) {
  const clues = new Map()
  for (const { id, text } of entries) {
    const code = key(text)
    if (!clues.has(code)) clues.set(code, { text, authors:[] })
    clues.get(code).authors.push(id)
  }
  const groups = [...clues.values()]
  const kept = groups.filter(group => group.authors.length === 1).map(group => group.text)
  return { kept, groups, removed:entries.length - kept.length }
}
