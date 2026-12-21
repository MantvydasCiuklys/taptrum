import { secondsFor } from '../shared/timing.mjs'
import { extensionMs } from './stages.mjs'
import { flipPlayer } from './flip.mjs'

import { arcadeSubmit, arcadeView, arcadeScore } from './arcade.mjs'
import {marketSubmit,marketScore,marketView} from './market.mjs'
import {scorePaths,validatePath} from './circuit.mjs'
import {editView,editSubmit,editScore} from './edit.mjs'
import {spotlightView,spotlightSubmit,spotlightScore} from './spotlight.mjs'
import {moodPoints,validPin} from '../shared/mood.mjs'
import {sellLots, validBid} from '../shared/bids.mjs'
import {liftPayout} from '../shared/lift.mjs'
import {drawAliases} from './decks/sketch.mjs'
import {validShot,results as shotResults} from '../shared/bank.mjs'
import {atlasView,atlasSubmit,atlasScore} from './atlas.mjs'
import {pressSubmit} from './press.mjs'
import {trainView,trainSubmit,trainScore} from './train.mjs'
import {tableView,tableScore} from './table.mjs'
import {vaultView,vaultSubmit,vaultScore} from './vault.mjs'
import {mosaicScore} from './mosaic.mjs'
import { lensView } from './lens.mjs'
import {spottedView} from './spotted.mjs'
import {setlistView} from './setlist.mjs'
import {plotView} from './plot.mjs'
import {buzzerView} from './buzzer.mjs'
import {shelfView,shelfSubmit,shelfScore} from './shelf.mjs'
import { talesScore, talesSubmit, talesView } from './tales.mjs'
import { billScore, billView } from './bill.mjs'
import { setEffect } from './dub.mjs'
import { photoScore, photoSubmit, photoView } from './photo.mjs'
import { taxiScore, taxiSubmit, taxiView } from './taxi.mjs'
import { pollScore, pollSubmit, pollView } from './poll.mjs'
import { pictureScore, pictureSubmit, pictureView } from './picture.mjs'
import { introScore, introSubmit, introView } from './intro.mjs'
import { wakeScore, wakeSubmit, wakeView } from './wake.mjs'
import { rankScore, rankSubmit, rankView } from './rank.mjs'
import { skyScore, skySubmit, skyView } from './sky.mjs'
import { parcelScore, parcelSubmit, parcelView } from './parcel.mjs'
import { callbackScore, callbackSubmit, callbackView } from './callback.mjs'
import { linkView, submitLink, scoreLinks } from './links.mjs'
import { beaconScore, beaconView } from './beacon.mjs'
import { bagsScore, bagsView } from './bags.mjs'
import { shopScore, shopSubmit, shopView } from './shop.mjs'
import {instruments,styleFor} from '../shared/music.mjs'
import { check, cleanText, InvalidAction } from './validation.mjs'
export { check, cleanText, InvalidAction } from './validation.mjs'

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

function normalized(value) {
  return value.normalize('NFKD').toLowerCase().replace(/^(?:a|an|the) /, '').replace(/[^\p{L}\p{N}]/gu, '')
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

function phraseKey(value) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/^[^\p{L}\p{N}]*(?:a|an|the)[^\p{L}\p{N}]+(?=[\p{L}\p{N}])/u, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

// Show each player only information they are allowed to see. In particular,
// the big screen never sees private words until the vote finishes.
export function turnView(room, seat, reveal) {
  const { card, game, drawer, guesses, players } = room
  const result = { prompt: '' }
  if (game === 'draw') {
    result.drawer = drawer
    result.guesses = guesses
    if (reveal || drawer === seat.id) result.word = card
    if (room.phase === 'reveal') result.posterOK = room.posterOK === true
    if (room.phase === 'reveal' && drawer === seat.id && room.strokes.length) result.cameoOK = !!room.cameoOK
    return result
  }
  if (room.performance) {
    const { performer, solved, marks } = room.performance
    result.performer = performer
    result.solved = solved
    result.passed = marks.length - solved
    result.turnIndex = marks.length + 1
    if (game === 'flip') {
      result.flip = { step: card.stage ?? 'live', next: room.order[room.round], finished: room.performance.finished }
      if (reveal) {
        result.performance = marks
        if (!room.performance.finished && card.word) result.flip.lastWord = card.word
      }
      else if (!card.stage && flipPlayer(room, seat)) {
        result.word = card.word
        result.category = card.category
      }
      return result
    }
    if (reveal) result.performance = marks
    else if (seat.id === performer) {
      result.word = card.word
      if (card.avoid) result.avoid = card.avoid
    }
    return result
  }
  if (!card) return result
  if (game === 'mosaic') return { prompt: card.prompt, mosaic: card.mosaic, team: room.team }
  if (game === 'lens') return { prompt: '', lens: lensView(room, seat) }
  if (game === 'spotted') return spottedView(room, seat)
  if (game === 'setlist') return { prompt: '', setlist: setlistView(room, seat) }
  if (game === 'plot') return { prompt: '', plot: plotView(room, seat) }
  if (game === 'buzzer') return { prompt: '', buzzer: buzzerView(room, seat) }
  if (game === 'picture') return pictureView(room, seat, reveal)
  if (game === 'shelf') return shelfView(room, seat, reveal)
  if (game === 'bill') return billView(room, seat, reveal)
  if (game === 'taxi') return taxiView(room, seat, reveal)
  if (game === 'poll') return pollView(room, seat, reveal)
  if (game === 'intro') return introView(room, seat, reveal)
  if (game === 'photo') return photoView(room, seat, reveal)
  if (game === 'wake') return wakeView(room, seat, reveal)
  if (game === 'rank') return rankView(room, seat, reveal)
  if (game === 'sky') return skyView(room, seat, reveal)
  if (game === 'parcel') return parcelView(room, seat, reveal)
  if (game === 'callback') return callbackView(room, seat, reveal)
  if (game === 'link') return linkView(room, seat, reveal)
  if (game === 'beacon') return beaconView(room)
  if (game === 'bags') return bagsView(room, seat)
  if (game === 'shop') return shopView(room, seat, reveal)
  if (game === 'cross') return { prompt: '', stage: card.stage, cross: card.cross }
  if (game === 'identity') {
    const mine = card.identities[seat.id]
    if (mine) {
      result.category = mine.category
      result.clues = mine.clues
    }
    if (reveal || mine) {
      result.identities = Object.fromEntries(Object.entries(card.identities)
        .filter(([id]) => reveal || id !== seat.id || seat.answer === true)
        .map(([id, identity]) => [id, identity.name]))
    }
    if (card.first) result.first = card.first
    return result
  }
  if (seat.answer !== undefined) result.answer = seat.answer
  if (card.stage) result.stage = card.stage
  if (reveal) {
    result.answers = Object.fromEntries(players.filter(p => p.answer !== undefined).map(p => [p.id, p.answer]))
  }
  switch (game) {
    case 'tales':
      result.tale = talesView(room, seat, reveal)
      break
    case 'table':
      Object.assign(result, tableView(room,seat,reveal))
      break
    case 'train':
      Object.assign(result, trainView(room,seat,reveal))
      break
    case 'press':
      result.pattern = card.pattern
      break
    case 'jobs':
      result.featured = card.featured
      if (reveal || card.stage === 'vote') result.choices = card.choices
      if (reveal || card.featured === seat.id) result.word = card.choices[card.correct]
      if (reveal) result.correct = card.correct
      break
    case 'atlas':
      Object.assign(result,atlasView(room,seat,reveal))
      break
    case 'mood':
      Object.assign(result, {prompt:card.prompt, featured:card.featured, axes:card.axes, category:card.category})
      break
    case 'lift':
      result.lift = {floors:card.floors, double:card.double}
      break
    case 'bid':
      result.auction = {items:card.items, range:card.range, copies:card.copies}
      if (card.tips[seat.id]) result.auction.tip = card.tips[seat.id]
      if (reveal) result.auction.sales = card.sales
      break
    case 'bank':
      result.rink = card
      break
    case 'spotlight':
      Object.assign(result,spotlightView(room,seat,reveal))
      break
    case 'mix':
      result.choices = instruments
      result.trackTitle = styleFor(card.track).name
      result.unlockAt = card.unlockAt
      // The host device provides the music, including when it also plays.
      if (seat === room.host || seat.id === room.host.playerId) result.audio = {track:card.track,missing:card.missing}
      if (reveal) result.correct = card.missing
      break
    case 'edit':
      Object.assign(result,editView(room,seat,reveal))
      break
    case 'circuit':
      result.choices = card.words
      if (reveal) Object.assign(result, {example:card.example,rare:card.rare})
      break
    case 'market':
      Object.assign(result,marketView(room,seat,reveal))
      break
    case 'interval':
    case 'recall':
    case 'signal':
      Object.assign(result, arcadeView(room, seat, reveal))
      break
    case 'vault':
    case 'quiz':
      result.prompt = card.question
      result.category = card.category ?? 'General knowledge'
      if (card.difficulty) result.questionDifficulty = card.difficulty
      result.choices = card.choices
      if (game === 'vault') Object.assign(result, vaultView(room, seat, reveal))
      // Record the current question on guest devices even if someone
      // returns to the lobby early. Answers still wait for the reveal.
      if (card.quizCard !== undefined) result.quizCard = card.quizCard
      if (reveal) Object.assign(result, { correct: card.correct, fact: card.fact })
      break
    case 'likely':
      result.prompt = card
      break
    case 'sync':
      result.prompt = card.prompt
      if (reveal) result.matches = card.matches
      break
    case 'imposter':
      result.category = card.category
      result.speakers = card.speakers
      // A phone that missed the deal can follow the clues until the
      // next round. Only the original speakers hold roles.
      if (card.other && card.speakers.includes(seat.id)) {
        // Even the odd player cannot tell which side they're on.
        result.word = card.imposter === seat.id ? card.other : card.word
      } else if (card.speakers.includes(seat.id)) {
        result.role = card.imposter === seat.id ? 'imposter' : 'insider'
        if (result.role === 'insider') result.word = card.word
      }
      if (reveal) Object.assign(result, { word: card.word, imposter: card.imposter, caught: card.caught })
      if (reveal && card.other) result.oddWord = card.other
      break
    case 'estimate':
      result.prompt = card.question
      result.unit = card.unit
      if (reveal) Object.assign(result, { correct: card.answer, fact: card.fact })
      break
    case 'dilemma':
      result.prompt = 'Would you rather…'
      result.choices = card
      break
    case 'timeline':
      result.prompt = 'Put these events in order'
      result.choices = card.map(item => item.event)
      if (reveal) result.years = card.map(item => item.year)
      break
    case 'readroom':
      result.prompt = card.prompt
      if (card.stage === 'predict') result.respondents = card.respondents
      if (reveal && card.correct !== undefined) result.correct = card.correct
      break
    case 'museum':
    case 'dub':
    case 'punchline':
      if (game === 'dub') result.dub = card.dub
      result.prompt = card.prompt
      if (card.entries) {
        result.choices = card.entries.map(entry => entry.text)
        const mine = card.entries.findIndex(entry => entry.author === seat.id)
        if (mine >= 0) result.mine = mine
        if (reveal) result.authors = card.entries.map(entry => entry.author)
        if (game === 'museum' && reveal) Object.assign(result, { correct: card.correct, fact: card.fact })
      }
      break
    case 'whosaid': {
      const fact = room.facts?.[room.round - 1]
      result.prompt = card.stage === 'write' ? 'Write one true fact about yourself.' : fact?.text ?? ''
      if (fact?.author === seat.id) result.isAuthor = true
      if (reveal && fact) result.author = fact.author
      break
    }
  }
  return result
}

function guessWord(room, player, text, points) {
  const guess = cleanText(text, 60)
  check(guess, 'Enter a guess of up to 60 characters.')
  const value = normalized(guess)
  const { card } = room
  if (room.game === 'identity') {
    const identity = card.identities[player.id]
    const names = [identity.name, ...identity.aliases].map(normalized)
    const correct = names.includes(value)
    if (correct) {
      if (!room.accuracyOnly) card.first ??= player.id
      player.answer = true
      player.gain = points + (card.first === player.id ? 300 : 0)
    }
    return { correct, close: !correct && names.some(name => almostName(value, name)) }
  }
  const key = normalized(card)
  const correct = value === key || (Object.hasOwn(aliases, key) && aliases[key].includes(value))
  room.guesses.push({ id: player.id, text: correct ? '' : guess, correct })
  if (room.guesses.length > 10) room.guesses.shift()
  if (correct) {
    player.answer = true
    player.gain = points
    room.players.find(p => p.id === room.drawer).gain += 500
  }
  return { correct }
}

export function submit(room, player, { round, stage, value, replacement, prediction, bank, effect }) {
  const remaining = room.endAt - Date.now()
  check(room.phase === 'play' && room.round === round && remaining > 0, 'This round has ended.')
  check(room.game !== 'bill', 'Submit a title or match the posters.')
  check(room.game !== 'cross', 'Choose a square or check the spoken word.')
  check(room.game !== 'beacon', 'Choose a mirror and an angle.')
  check(room.game !== 'bags', 'Choose a bag to tag or release.')
  // These games also distinguish stages by the answer type or the player's role.
  const optionalStage = room.game === 'imposter' || room.game === 'museum' || room.game === 'tales'
  if (room.card.stage && (!optionalStage || stage !== undefined)) {
    check(stage === room.card.stage, 'The stage changed. Try again.')
  }
  check(player.id !== room.drawer && player.answer === undefined, 'You’ve already played this round.')
  if (room.game === 'wake') return wakeSubmit(room, player, value)
  if (room.game === 'callback') return callbackSubmit(room, player, value)
  if (room.game === 'link') return submitLink(room, player, value)
  if (room.game === 'picture') return pictureSubmit(room, player, value)
  if (room.game === 'photo') return photoSubmit(room, player, value)
  if (room.card.stage === 'write') {
    if (room.game === 'museum') {
      const text = cleanText(value, 80)
      const key = phraseKey(text)
      check(key, 'Write a label of up to 80 characters.')
      // Never identify whether a match came from a guest, the collection
      // or the house bluff. Keep the accepted text private until voting.
      const taken = [room.card.use, room.card.fake, ...room.players.map(p => p.answer)]
      check(!taken.some(label => label !== undefined && phraseKey(label) === key),
        'That label is taken. Try a different idea.')
      player.answer = text
      return
    }
    const limit = room.game === 'dub' ? 52 : room.game === 'punchline' ? 80 : 100
    const text = cleanText(value, limit)
    check(/[^\p{Cf}\p{Mn}\s]/u.test(text), `Write a response of up to ${limit} characters.`)
    if (room.game === 'dub') setEffect(room.card, player, effect)
    player.answer = text
    return
  }
  // Extra time keeps submissions open without replenishing the speed bonus.
  const bonusTime = Math.max(0, remaining - extensionMs * (room.extensions ?? 0))
  const points = room.accuracyOnly ? 1000 :
    500 + Math.round(500 * Math.min(1, bonusTime / (secondsFor(room.game, room.settings?.[room.game]?.pace) * 1000)))
  switch (room.game) {
    case 'parcel':
      parcelSubmit(room, player, value)
      break
    case 'shop':
      shopSubmit(room, player, value)
      break
    case 'sky':
      skySubmit(room, player, value)
      break
    case 'taxi':
      taxiSubmit(room, player, value)
      break
    case 'poll':
      pollSubmit(room, player, value)
      break
    case 'intro':
      introSubmit(room, player, value)
      break
    case 'rank':
      rankSubmit(room, player, value)
      break
    case 'tales':
      talesSubmit(room, player, value)
      break
    case 'vault':
      vaultSubmit(room, player, value, bank)
      break
    case 'table':
      throw new InvalidAction('Use a seat offer or choose Happy here.')
    case 'setlist':
      throw new InvalidAction('Take the mic or listen for a song you know.')
    case 'plot':
      throw new InvalidAction('Choose a picture or pass the story on.')
    case 'shelf':
      shelfSubmit(room, player, value)
      break
    case 'train':
      trainSubmit(room, player, value)
      break
    case 'press':
      pressSubmit(room, player, value, points)
      break
    case 'jobs': {
      const mine = player.id === room.card.featured
      if (room.card.stage === 'pitch') check(mine && value === 'ready','Only the seller can open guesses.')
      else check(!mine && Number.isInteger(value) && value >= 0 && value < 3, 'Choose a pitch from the list.')
      break
    }
    case 'atlas':
      atlasSubmit(room,player,value)
      break
    case 'mood':
      check(validPin(value), 'Place a pin inside the map.')
      break
    case 'lift':
      check(Number.isInteger(value) && value >= 0 && value < room.card.floors.length, 'Choose a floor.')
      break
    case 'bid':
      check(player.token !== null && Object.hasOwn(room.card.tips, player.id), 'Join the auction to bid.')
      check(validBid(value), 'Divide all 10 coins across the three items.')
      break
    case 'bank':
      check(validShot(value), 'Set the angle and power of your shot.')
      break
    case 'spotlight':
      spotlightSubmit(room,player,value,prediction)
      break
    case 'mix':
      check(Date.now()>=room.card.unlockAt,'Listen to the second mix first.')
      check(Number.isInteger(value)&&value>=0&&value<4,'Choose one instrument.')
      if(room.card.missing===value)player.gain=1000
      break
    case 'edit':
      editSubmit(room,player,value,replacement)
      break
    case 'circuit':
      validatePath(room.card,value)
      break
    case 'market':
      marketSubmit(value)
      break
    case 'interval':
    case 'recall':
    case 'signal':
      arcadeSubmit(room, player, value)
      break
    case 'flip':
      throw new InvalidAction('Give clues out loud.')
    case 'mime':
    case 'describe':
      throw new InvalidAction('Call out your guesses to the performer.')
    case 'sync': {
      const text = cleanText(value, 36)
      const key = phraseKey(text)
      check(key.length, 'Enter a word or phrase of up to 36 characters.')
      // Only the first response is accepted, and its original spelling
      // represents the group at reveal, regardless of seating order.
      const group = room.card.matches.find(group => phraseKey(group.text) === key)
      if (group) group.ids.push(player.id)
      else room.card.matches.push({ text, ids: [player.id] })
      player.answer = text
      return
    }
    case 'draw':
    case 'identity':
      return guessWord(room, player, value, points)
    case 'quiz':
      check(Number.isInteger(value) && value >= 0 && value < room.card.choices.length, 'Choose an answer.')
      if (room.card.correct === value) player.gain = points
      break
    case 'imposter':
      check(room.card.stage === 'vote', 'Wait for voting to start.')
      check(player.token !== null && room.card.speakers.includes(player.id), 'Only this round’s speakers can vote.')
      // Going offline or leaving after the deal cannot remove a suspect.
      check(value !== player.id && room.card.speakers.includes(value), 'Vote for another speaker.')
      break
    case 'likely':
      check(room.players.some(p => p.id === value && p.token !== null), 'Choose a player.')
      break
    case 'estimate':
      check(Number.isInteger(value) && value >= 0 && value <= 999999, 'Enter a whole number from 0 to 999,999.')
      break
    case 'dilemma':
      check(value === 0 || value === 1, 'Choose one of the two options.')
      break
    case 'timeline': {
      check(typeof value === 'string' && /^[0-3]{4}$/.test(value) && new Set(value).size === 4,
        'Use each event exactly once.')
      const sorted = room.card.map(item => item.year).sort((a, b) => a - b)
      player.gain = [...value].filter((index, i) => room.card[index].year === sorted[i]).length * 250
      break
    }
    case 'readroom':
      if (room.card.stage === 'raise') check(value === 0 || value === 1, 'Choose yes or no.')
      else check(Number.isInteger(value) && value >= 0 && value <= room.card.respondents, 'Choose a valid count.')
      break
    case 'museum':
    case 'dub':
    case 'punchline': {
      const entries = room.card.entries
      check(Number.isInteger(value) && value >= 0 && value < entries.length, 'Choose a response.')
      check(entries[value].author !== player.id, 'Vote for someone else’s response.')
      break
    }
    case 'whosaid':
      check(room.players.some(p => p.id === value), 'Choose a player.')
      break
  }
  player.answer = value
}

function popularChoices(players) {
  const votes = new Map()
  for (const { answer } of players) {
    if (answer !== undefined) votes.set(answer, (votes.get(answer) ?? 0) + 1)
  }
  const high = Math.max(0, ...votes.values())
  return new Set([...votes.keys()].filter(value => votes.get(value) === high))
}

// Speed and exact-order points are calculated privately at submission. Games
// whose results depend on everyone else can only be scored at the reveal.
export function finishScoring(room) {
  const { game, card, players, facts, round } = room
  if (game === 'interval' || game === 'signal' || game === 'recall') arcadeScore(room)
  else if (game === 'market') marketScore(room)
  else if (game === 'circuit') scorePaths(room)
  else if (game === 'edit') editScore(room)
  else if (game === 'spotlight') spotlightScore(room)
  else if (game === 'mood') {
    const star = players.find(p => p.id === card.featured)
    for (const p of players) if (p !== star) p.gain = moodPoints(p.answer, star?.answer)
  }
  else if (game === 'atlas') atlasScore(room)
  else if (game === 'bank') {
    const shots = shotResults(card, Object.fromEntries(players.map(p => [p.id,p.answer])))
    // Devices can recreate the motion from two integers. The server's
    // rounded distances and ties are final, even across browser engines.
    card.ranking = shots.map(({id,distance,closest,gain})=>({id,distance,closest,gain}))
    for (const p of players) p.gain = shots.find(s => s.id === p.id)?.gain ?? 0
  }
  else if (game === 'lift') {
    const answers = players.map(p => p.answer)
    for (const p of players) p.gain = liftPayout(card.floors, answers, p.answer)
  }
  else if (game === 'bid') {
    const bids = Object.fromEntries(players.map(p => [p.id,p.answer]))
    const { sales, gains } = sellLots(card.values, card.copies, bids)
    card.sales = sales
    for (const p of players) p.gain = gains[p.id] ?? 0
  }
  else if (game === 'train') trainScore(room)
  else if (game === 'table') tableScore(room)
  else if (game === 'vault') vaultScore(room)
  else if (game === 'mosaic') mosaicScore(room)
  else if (game === 'picture') pictureScore(room)
  else if (game === 'shelf') shelfScore(room)
  else if (game === 'tales') talesScore(room)
  else if (game === 'bill') billScore(room)
  else if (game === 'taxi') taxiScore(room)
  else if (game === 'poll') pollScore(room)
  else if (game === 'intro') introScore(room)
  else if (game === 'photo') photoScore(room)
  else if (game === 'wake') wakeScore(room)
  else if (game === 'rank') rankScore(room)
  else if (game === 'sky') skyScore(room)
  else if (game === 'parcel') parcelScore(room)
  else if (game === 'callback') callbackScore(room)
  else if (game === 'link') scoreLinks(room)
  else if (game === 'beacon') beaconScore(room)
  else if (game === 'bags') bagsScore(room)
  else if (game === 'shop') shopScore(room)
  else if (game === 'jobs' && card.stage === 'vote') {
    const seller = players.find(p => p.id === card.featured)
    for (const p of players) {
      if (p === seller || p.answer !== card.correct) continue
      p.gain = 500
      if(seller) seller.gain += 250
    }
  }
  else if (game === 'sync') {
    card.matches.sort((a, b) => b.ids.length - a.ids.length)
    for (const { ids } of card.matches) {
      for (const p of players) if (ids.includes(p.id)) p.gain = 250 * (ids.length - 1)
    }
  } else if (game === 'likely' || game === 'dilemma') {
    const popular = popularChoices(players)
    for (const p of players) if (popular.has(p.answer)) p.gain = 500
  } else if (game === 'imposter') {
    const speakers = players.filter(p => card.speakers.includes(p.id))
    const popular = popularChoices(speakers)
    card.caught = popular.size === 1 && popular.has(card.imposter)
    for (const p of speakers) {
      if (card.caught && p.id !== card.imposter) p.gain = 500
      if (popular.size && !card.caught && p.id === card.imposter) p.gain = 1000
    }
  } else if (game === 'estimate') {
    const guesses = players.filter(p => p.answer !== undefined)
    const distance = p => Math.abs(p.answer - card.answer)
    const best = Math.min(...guesses.map(distance))
    for (const p of guesses) if (distance(p) === best) p.gain = 1000
  } else if (game === 'readroom') {
    for (const p of players) {
      if (p.answer === undefined) continue
      if (p.answer === card.correct) p.gain = 1000
      else if (Math.abs(p.answer - card.correct) === 1) p.gain = 500
    }
  } else if (game === 'punchline' || game === 'museum' || game === 'dub') {
    for (const p of players) {
      if (p.answer === undefined) continue
      if (game === 'museum' && p.answer === card.correct) p.gain += 500
      const author = card.entries[p.answer].author
      if (author) players.find(candidate => candidate.id === author).gain += game === 'museum' ? 250 : game === 'dub' ? 100 : 500
    }
  } else if (game === 'whosaid') {
    const fact = facts[round - 1]
    if (fact) {
      for (const p of players) {
        // The author participates to avoid giving themselves away. Discard
        // their decoy before any ballot totals or results leave the server.
        if (p.id === fact.author) p.answer = undefined
        else if (p.answer === fact.author) p.gain = 500
      }
    }
  }
  for (const p of players) p.score += p.gain
}
