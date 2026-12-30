import { adjustDifficulty, difficulties, selectedDifficulty } from './quiz.mjs'
import { decodeDraws } from '../shared/quiz-codec.mjs'
import { answerHost, handoffView, hostDeck, inviteHost, isDisplay } from './handoff.mjs'
import { games } from '../shared/games.mjs'
import { isFamilyTopic, roomAllows } from '../shared/family.mjs'
import { activeFlipId, correctFlip, flipPlayer, nextFlipCard, offerFlipSteal, sharedPlayers, startFlipRelay } from './flip.mjs'
import { paceOptions, secondsFor } from '../shared/timing.mjs'
import { browseDeck, chooseCategory, cleanHistory, deal, deckKey, randomInt, selectedTopics, shuffle, validDrawIds, validQuizIds, validTopics, validWordIds } from './deal.mjs'
import { setWordHints, wordHintView } from './replayHints.mjs'
import { challengeQuestion, decideReview, prepareReview, questionPending, reviewView } from './questionReview.mjs'
import { nightView, editQueue, nextGame, nominate, skipTonight, recordGame, clearNominations } from './night.mjs'
import { assignClub, editTournament } from './tournament.mjs'
import { finishTiebreak, keepTie, startTiebreak, submitTiebreak, tiebreakPending } from './tiebreak.mjs'
import { arcadeDeal } from './arcade.mjs'
import { marketDeal, shouldRetry } from './market.mjs'
import { circuitDeal } from './circuit.mjs'
import { editDeal } from './edit.mjs'
import { pressDeal } from './press.mjs'
import { trainDeal } from './train.mjs'
import { tableDeal, tableMove, tableSettled } from './table.mjs'
import { vaultDeal } from './vault.mjs'
import { mosaicColumns, mosaicDeal, mosaicMove } from './mosaic.mjs'
import { lensColumns, lensDeal, uncover } from './lens.mjs'
import { archiveSpotted, spottedDeal, spottedJoin, spottedMove } from './spotted.mjs'
import { setlistDeal, songMove } from './setlist.mjs'
import { finishChapter, plotDeal, storyMove } from './plot.mjs'
import { buzzerDeal, buzzerMove, removeBuzz } from './buzzer.mjs'
import { wakeDeal } from './wake.mjs'
import { pictureDeal } from './picture.mjs'
import { shelfDeal } from './shelf.mjs'
import { taleLie, talesDeal } from './tales.mjs'
import { callbackDeal } from './callback.mjs'
import { linkDeal } from './links.mjs'
import { brainDeal } from './brain.mjs'
import { receiptDeal } from './receipt.mjs'
import { potatoDeal, replaceHolder } from './potato.mjs'
import { alibiDeal } from './alibi.mjs'
import { auctionDeal, sold } from './live-auction.mjs'
import { storyDeal } from './story.mjs'
import { billDeal, billMove, emptyCrew } from './bill.mjs'
import { clearMedia, mediaAlbum, withdrawMedia } from './media.mjs'
import { taxiDeal } from './taxi.mjs'
import { pollDeal } from './poll.mjs'
import { dubDeal, setCameo } from './dub.mjs'
import { introDeal, setPlaylist } from './intro.mjs'
import { rankDeal } from './rank.mjs'
import { retrySky, skyDeal } from './sky.mjs'
import { nextShift, parcelDeal } from './parcel.mjs'
import { aimBeacon, beaconDeal } from './beacon.mjs'
import { bagsDeal, tagBag } from './bags.mjs'
import { nextShopPick, shopDeal } from './shop.mjs'
import { crossDeal, crossMove, customGrid, nextCrossTurn, refreshCrossRoles } from './cross.mjs'
import { beginQuiz, configureCustom, customView, takeCustom } from './custom.mjs'
import { finishGuestCards, forgetGuestCards, guestView, setGuestMode, submitGuestCards, takeGuestPrompt, validateGuestMode } from './guestCards.mjs'
import { chooseSketch, sketchDeal } from './sketch.mjs'
import { openClue } from './identity.mjs'
import { reviewMatches, startDebate, startPlayoff } from './social-rounds.mjs'
import { questionKey } from '../shared/custom.mjs'
import { beginRelayLeg, contribute, relayView, selectPrint, showChain } from './relay.mjs'
import { check, cleanText, finishScoring, InvalidAction, offerSteal, stealWord, submit, turnView } from './rules.mjs'
import { eligible, extensionMs, isOpeningStage, openBallot } from './stages.mjs'
import { validBrush, validPoints } from './strokes.mjs'
import { attachScreens, screenSeat } from './screens.mjs'
import { spectatorView } from './spectators.mjs'
import { acknowledge, canStart, checking, essentialPlayer, newFlow, pacingView, readyDelay, startCheck } from './pacing.mjs'
import { postcards, forgetPostcards, makePostcard } from './postcards.mjs'
import { toggleErrands, changeErrand, errandView } from './errands.mjs'
export { check, InvalidAction } from './rules.mjs'

const letters = 'BCDFGHJKMNPQRSTVWXYZ'
const randomHex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), byte => byte.toString(16).padStart(2, '0')).join('')
// Keep one session per device. The host's optional player owns a place in
// the roster, while credentials, socket, heartbeat and admin rights all
// stay on room.host. Only a null token marks a player who explicitly left.
const participants = room => [room.host, ...(room.sharedPhone ? [] : room.players.filter(p => p.id !== room.host.playerId)), ...(room.displays ?? [])]
export const members = room => [...participants(room), ...(room.waiting ?? [])]
export function playingSeat(room, seat) {
  if (seat !== room.host || !seat.playerId) return seat
  return room.players.find(p => p.id === seat.playerId) ?? seat
}

export const isWaiting = (room, seat) => room.waiting?.includes(seat) ?? false
// Untimed games can accept new players throughout play. Spotted also
// lets everyone put their phones away, including a host playing along.
const untimedDeals = { mosaic: mosaicDeal, lens: lensDeal, spotted: spottedDeal, buzzer: buzzerDeal }
const untimed = game => Object.hasOwn(untimedDeals, game)
const openRoster = room => room.phase === 'lobby' || (room.phase === 'play' && untimed(room.game))
const liveSpotted = room => room.game === 'spotted' && room.phase === 'play'
const sleepGrace = 45 * 60_000
const lobbyGrace = 90_000
function seatDeadline(room, seat) {
  const grace = seat.resting || liveSpotted(room) ? sleepGrace : lobbyGrace
  return Math.max(seat.seenAt + grace, seat.lobbyUntil ?? 0)
}
export const hostTimeout = room => liveSpotted(room) ? sleepGrace : 10 * 60_000
export const seatExpired = (room, seat, now) => seat !== room.host && seat.id !== room.host.playerId &&
  (openRoster(room) || isWaiting(room, seat) || isDisplay(seat)) && seat.seenAt != null && now >= seatDeadline(room, seat)
const online = p => !!p.socket || p.connected === true
const ready = p => !p.resting && online(p)
export const privateAction = type => type === 'selectPrint' || type === 'freshQuiz' || type === 'freshDraw' || type === 'freshWords' || type === 'openClue' || type === 'dealErrand'
const controls = new Set(['queue','nextGame','game','configure','start','lobby','vote','extend','next','reveal','showChain','pause','unpause',
  'checkReady','cancelReady','overrideReady','holdAdvance','reviewMatches','tournament','decideTie','reviewQuestion'])
const toggles = { duo:'imposter', lastChance:'imposter', chooseWord:'draw', debate:'dilemma', playoffs:'punchline', teamRelay:'flip' }
const canPause = ({ game, card }) => !untimed(game) && !['interval', 'recall', 'mix', 'setlist', 'intro', 'dub'].includes(game) &&
  (game !== 'flip' || !card.stage)
const rotates = game => ['draw','flip','mime','describe','edit','spotlight','mood','picture','jobs','plot','tales','brain'].includes(game)
// A new deal needs a full set of roles. A brief disconnect can be
// recovered on the result screen without forcing the game to end.
const needsCrew = new Set(['imposter', 'signal', 'setlist', 'taxi', 'table', 'picture', 'sky', 'shop', 'photo', 'soundbooth', 'dub', 'readroom', 'lift', 'bank', 'wake', 'parcel', 'beacon', 'bags', 'bid', 'link', 'callback', 'brain', 'receipt', 'potato', 'alibi', 'auction', 'story'])

function crewShortage(room) {
  if (!needsCrew.has(room.game) || room.phase !== 'reveal' || room.round >= plannedRounds(room)) return
  if (tooFewPlayers(room)) return 'left'
  if (room.players.filter(ready).length < games[room.game].min) return 'offline'
  if (room.game === 'picture' && !room.order.slice(room.round).some(id =>
    room.players.some(p => p.id === id && ready(p)))) return 'offline'
}

function position(room) {
  const parts = [room.game, room.gameInstance, room.phase, room.round, room.card?.stage, room.relay?.index, room.relay?.step]
  if (room.unpicked) parts.push('open')
  if (room.replacement) parts.push('replacement')
  if (room.handoffs) parts.push('host'+room.handoffs)
  if (room.flow) parts.push(room.flow.key)
  if (room.game === 'shop') parts.push(room.card?.pick)
  if (room.performance?.stealer) parts.push('bonus')
  if (room.tiebreak) parts.push('tie', room.tiebreak.attempt, room.tiebreak.stage)
  if (room.game === 'potato') parts.push(room.card?.turn)
  if (room.game === 'story') parts.push(room.card?.step)
  // If a player leaves or rejoins as the host taps Next, never turn an
  // instruction to advance into an instruction to finish, or vice versa.
  if (crewShortage(room)) parts.push('finish')
  // Both edges of a break invalidate pending actions, even if they happen
  // in the same millisecond or a phone misses the paused view altogether.
  if (room.clockRevision) parts.push(room.clockRevision)
  return parts.join('.')
}

function total(room) {
  if (room.phase === 'final') return room.round
  if (crewShortage(room) || (room.phase === 'play' && needsCrew.has(room.game) && tooFewPlayers(room))) return room.round
  if (room.game === 'bill' && emptyCrew(room)) return room.round
  return plannedRounds(room)
}

function plannedRounds(room) {
  if (room.phase === 'lobby' && (rotates(room.game) || room.game === 'whosaid')) {
    const seats = Math.max(games[room.game].min, room.players.filter(ready).length)
    return room.game === 'flip' && room.settings?.flip?.teamRelay && seats >= 4 ? seats + seats % 2 : seats
  }
  if (rotates(room.game)) return room.order.length
  if (room.game === 'whosaid') return room.facts ? Math.max(1, room.facts.length) : Math.max(games.whosaid.min, room.players.length)
  const length = room.lengths?.[room.game] ?? games[room.game].rounds
  if (room.game === 'intro' && room.playlist && room.phase !== 'lobby') return Math.min(length, room.playlist.titles.length)
  const pack = room.customPacks?.quiz
  if (room.phase !== 'lobby' && room.game === 'quiz' && pack?.mode === 'only') return room.customRounds ?? Math.min(length, pack.cards.length)
  return length
}

function checkGame(game) {
  check(typeof game === 'string' && Object.hasOwn(games, game), 'Choose a game.')
}

function quizPreferenceAvailable(room, seat) {
  return room.phase === 'lobby' && seat !== room.host && seat.id !== room.host.playerId &&
    seat.token !== null && room.players.includes(seat) &&
    (deckKey(room.game) === 'quiz' || seat.seenQuiz !== undefined)
}

function setFreshQuiz(room, seat, seen) {
  check(quizPreferenceAvailable(room, seat), 'Change this preference as a guest in the quiz lobby.')
  // Let an opted-in guest withdraw even after the host changes games.
  if (seen === null) {
    delete seat.seenQuiz
    return
  }
  check(deckKey(room.game) === 'quiz', 'Choose Trivia Rush or Bank It first.')
  if (typeof seen === 'string') {
    const counters = decodeDraws(seen)
    seen = counters?.flatMap((n, id) => n ? [id] : [])
  }
  check(validQuizIds(seen), 'Check the list of previously played questions.')
  seat.seenQuiz = [...seen]
}

function drawPreferenceAvailable(room, seat) {
  return room.phase === 'lobby' && room.players.includes(seat) && seat.id !== room.host.playerId && seat.token !== null &&
    ((room.game === 'draw' && room.customPacks?.draw?.mode !== 'only') || !!seat.seenDraw)
}

function setFreshDraw(room, seat, { seen, recent = [] }) {
  check(drawPreferenceAvailable(room, seat), 'Change this preference as a guest in the lobby.')
  if (seen === null) {
    delete seat.seenDraw
    return
  }
  check(room.game === 'draw' && room.customPacks?.draw?.mode !== 'only', 'Choose built-in words in Sketch It first.')
  check(validDrawIds(seen) && seen.length && validDrawIds(recent) && recent.length <= 12 &&
    recent.every(id => seen.includes(id)), 'Check the list of previously revealed words.')
  seat.seenDraw = { seen: [...seen], recent: [...recent] }
}

// Project a separate view for each device. Never serialize private seats, the
// deck, or results-in-progress (including gains, which would give answers away).
export function roomState(room, seat) {
  const { code, game, phase, round, endAt } = room
  if (isDisplay(seat)) return {...roomState(room, screenSeat), display:true, watchOnly:true}
  if (isWaiting(room, seat)) {
    const { id, name, avatar } = seat
    return { code, game, me: id, waiting: true, guest: { id, name, avatar }, serverNow: Date.now(),
      phase: 'waiting', live: spectatorView(room, total(room)), ...(seat.resting ? { resting: true } : {}) }
  }
  const reveal = phase === 'reveal' || phase === 'final'
  const player = playingSeat(room, seat)
  // Relay assigns a private prompt to every non-host during play. Use its
  // shared view then, and only the revealed steps of the gallery afterward.
  const viewer = seat === screenSeat && (game === 'lens' || (game === 'relay' && phase === 'play'))
    ? room.host : player
  const base = {
    code, game, phase, round, total: total(room), endAt, extensions: room.extensions ?? 0, serverNow: Date.now(),
    ...(room.unpicked ? { unpicked: true } : {}),
    ...(room.family ? { family: true } : {}),
    ...(room.locked ? { locked: true } : {}),
    ...pacingView(room),
    pace: room.settings?.[game]?.pace ?? 1, topics: selectedTopics(room),
    accuracyOnly: !!room.accuracyOnly,
    widen: !room.activeCategory && room.settings?.[game]?.widen === true,
    randomCategory: !!room.settings?.[game]?.randomCategory,
    ...(game === 'imposter' ? {
      closeWords: !!room.settings?.imposter?.closeWords, duo: !!room.settings?.imposter?.duo,
      lastChance: room.settings?.imposter?.lastChance !== false,
    } : {}),
    ...(game === 'draw' ? { chooseWord: room.settings?.draw?.chooseWord !== false } : {}),
    ...(game === 'dilemma' ? { debate: !!room.settings?.dilemma?.debate } : {}),
    ...(game === 'punchline' ? { playoffs: !!room.settings?.punchline?.playoffs } : {}),
    ...(game === 'flip' ? { teamRelay: phase === 'lobby' ? !!room.settings?.flip?.teamRelay : !!room.flipTeams } : {}),
    ...(deckKey(game) === 'quiz' ? {difficulty:selectedDifficulty(room)} : {}),
    remote: room.remote, position: position(room), me: player.id, gameInstance: room.gameInstance ?? code,
    ...(game === 'relay' ? relayView(room, viewer) : turnView(room, viewer, reveal)),
    players: room.players.map(p => ({
      id: p.id, name: p.name, avatar: p.avatar, connected: online(p), left: p.token === null,
      ...(phase === 'lobby' && !p.resting && online(p) && p.waveUntil > Date.now() ? {waveUntil:p.waveUntil} : {}),
      ...(p.resting ? { resting: true } : {}),
      // Finalist authors sit out the playoff. Giving other phones a list
      // of eligible or waiting voters would identify the two writers.
      eligible: !p.resting && (phase !== 'play' || room.card?.stage === 'playoff' || eligible(room,p)),
      answered: p.answer !== undefined && (reveal || !['steal', 'playoff'].includes(room.card?.stage)),
      score: p.score, gain: reveal ? p.gain : 0,
    })),
  }
  if (phase === 'lobby') base.postcards = postcards(room, ready)
  if (room.errands?.enabled) base.errands = errandView(room, player)
  if (room.replacement) base.replacement = true
  const review = reviewView(room, seat)
  if (review) base.questionReview = review
  if (phase === 'reveal' && (seat === room.host || seat.id === room.remote || seat === screenSeat)) {
    base.crewShortage = crewShortage(room)
  }
  if (game === 'intro' && room.playlist) {
    base.playlist = { count: room.playlist.titles.length }
    if (seat === room.host && phase === 'lobby') base.playlist.titles = room.playlist.titles
    base.topics = []
    base.randomCategory = false
  }
  if (room.host.playerId) base.phoneMode = true
  if (room.sharedPhone) base.sharedPhone = true
  if (game === 'flip' && room.customPacks?.flip?.mode === 'only') base.topics = []
  if (seat === room.host && room.tv) base.tvConnected = true
  const invitation = handoffView(room, seat)
  if (invitation) base.hostOffer = invitation
  if ((seat === screenSeat || seat === room.host) && room.tvDistance) base.tvDistance = true
  if (seat === screenSeat) base.waitingCount = room.waiting?.length ?? 0
  if (phase === 'final' && room.finishers) base.finishers = room.finishers
  if (player !== seat) base.hosting = true
  if (quizPreferenceAvailable(room, seat)) base.freshQuiz = seat.seenQuiz !== undefined
  if (drawPreferenceAvailable(room, seat)) base.freshDraw = !!seat.seenDraw
  Object.assign(base, wordHintView(room, seat))
  const guestCards = guestView(room, player)
  if (guestCards) base.guestCards = guestCards
  if (game === 'draw' && phase === 'reveal' && seat !== room.host && seat !== screenSeat && room.drawCard != null) {
    base.drawCard = room.drawCard
  }
  if (game === 'mosaic') base.columns = mosaicColumns(room)
  if (game === 'picture') base.columns = room.settings?.picture?.columns ?? 3
  if (game === 'lens') base.columns = lensColumns(room)
  if (game === 'cross' && phase === 'lobby' && room.settings?.cross?.wordGrid) {
    base.wordGrid = room.settings.cross.wordGrid
  }
  if (phase === 'play') {
    base.canPause = canPause(room)
    if (room.pausedAt != null) {
      base.pausedMs = endAt - room.pausedAt
      base.endAt = 0
    }
  }
  // Personal nominations follow the player. A private pack belongs to
  // the same controller across switches between hosting and playing.
  if (phase === 'lobby' || phase === 'final') Object.assign(base, nightView(room, player), customView(room, seat))
  if (seat === room.host || seat.id === room.remote) {
    base.waitingCount = room.waiting?.length ?? 0
    if (phase === 'lobby' || (phase === 'final' && deckKey(game) === 'quiz')) base.deck = browseDeck(room)
  }
  // History indexes may reveal private trays, ideas or missing objects.
  const hideHistory = room.tiebreak?.stage === 'answer' || phase === 'play' && (game === 'draw' || game === 'imposter' || game === 'identity' || game === 'tales' || game === 'shop' ||
    game === 'brain' || game === 'receipt' || game === 'potato' ||
    game === 'alibi' || game === 'auction' || game === 'story' ||
    (game === 'flip' && !room.sharedPhone) || (game === 'shelf' && room.card?.stage === 'vote'))
  if (seat === room.host && !hideHistory) {
    const key = deckKey(game)
    const played = room.history?.[key] && hostDeck(room, key)
    if (played) base.history = { [key]: played }
    if (room.tiebreak?.attempt && key !== 'estimate') {
      const estimates = hostDeck(room, 'estimate')
      if (estimates) base.history = { ...base.history, estimate: estimates }
    }
    // A remote can advance past a quiz before the TV resumes polling.
    // Catch the host up between games, even if the active title changed.
    if (key !== 'quiz' && (phase === 'lobby' || phase === 'final') && room.history?.quiz) {
      const questions = hostDeck(room, 'quiz')
      if (questions) base.history = { ...base.history, quiz: questions }
    }
  }
  return base
}

// Replay history is an optional update for the host's browser. Each deal
// replaces its deck, so an ordered socket needs each version only once.
// A resume creates a fresh session. Worker polls still use full roomState.
function socketState(room, seat) {
  const state = roomState(room, seat)
  const session = seat.socket?.data?.session
  if (session?.spectating) delete session.spectating
  if (state.history && session) {
    const sent = session.sentHistory ??= new WeakSet()
    for (const [game, deck] of Object.entries(state.history)) {
      if (sent.has(deck)) delete state.history[game]
      else sent.add(deck)
    }
    if (!Object.keys(state.history).length) delete state.history
  }
  return state
}

function publish(room) {
  refreshPresence(room)
  for (const seat of participants(room)) seat.socket?.emit('state', socketState(room, seat))
  room.tv?.socket?.emit('state', roomState(room, screenSeat))
  // Avoid exposing the timing of private submissions to waiting phones.
  for (const guest of room.waiting ?? []) {
    const socket = guest.socket
    if (!socket) continue
    const view = roomState(room, guest)
    const key = JSON.stringify(view.live)
    if (socket.data.session.spectating !== key) {
      socket.data.session.spectating = key
      socket.emit('state', view)
    }
  }
}

function cancelAnswerGrace(player) {
  if (!player.answerGrace) return
  clearTimeout(player.answerGrace)
  delete player.answerGrace
}

// Leave an extension on the same clock, but drop pending reconnects
// whenever play stops, pauses or moves to a different stage.
function stopClock(room) {
  clearTimeout(room.timer)
  room.players.forEach(cancelAnswerGrace)
}

function resetTurn(room) {
  clearMedia(room)
  delete room.offer
  stopClock(room)
  delete room.missingPlayer
  delete room.skipPause
  delete room.flow
  room.endAt = 0
  room.pausedAt = undefined
  room.clockRevision = 0
  room.extensions = 0
  room.card = undefined
  room.drawer = undefined
  delete room.pendingDraw
  delete room.drawCard
  delete room.wordCards
  delete room.questionReview
  delete room.replacement
  delete room.posterOK
  delete room.cameoOK
  room.performance = undefined
  room.guesses = []
  room.strokes = []
  room.pointCount = 0
  for (const p of room.players) {
    delete p.spotted
    p.answer = undefined
    p.gain = 0
  }
}

function setDeadline(room, endAt) {
  clearTimeout(room.timer)
  room.endAt = endAt
  // Only local Socket.IO rooms have a socket property. An unplugged host
  // can still have an active game on its players' devices.
  if (Object.hasOwn(room.host, 'socket') && endAt > 0) {
    // A reloading phone can cross a stage change or quick pause. Keep
    // only the time left on its original reconnect window.
    if (room.phase === 'play') for (const p of room.players) {
      const session = p.id === room.host.playerId ? room.host : p
      if (session.seenAt != null && p.token !== null && !online(p) && !p.answerGrace) {
        waitForAnswer(room, p, session.seenAt)
      }
    }
    const timer = room.timer = setTimeout(() => {
      if (timer !== room.timer) return
      const strokes = room.strokes
      advanceClock(room, endAt)
      publish(room)
      if (room.game === 'draw' && room.strokes !== strokes) broadcastCanvas(room)
    }, Math.max(0, endAt - Date.now())).unref()
  }
}

function pause(room, now = Date.now()) {
  check(room.phase === 'play' && room.endAt > now, 'There’s no active timer.')
  check(canPause(room), 'This game can’t be paused.')
  stopClock(room)
  // Keep the original deadline in the server snapshot. Its distance from
  // pausedAt includes every extension and stays constant across reloads.
  room.pausedAt = now
  room.clockRevision = (room.clockRevision ?? 0) + 1
}

function unpause(room, now = Date.now()) {
  check(room.phase === 'play' && room.pausedAt != null, 'The game isn’t paused.')
  delete room.offer
  if (room.missingPlayer) {
    const player = room.players.find(p => p.id === room.missingPlayer)
    if (player && !online(player)) room.skipPause = player.id
    delete room.missingPlayer
  }
  const remaining = room.endAt - room.pausedAt
  room.pausedAt = undefined
  room.clockRevision++
  setDeadline(room, now + remaining)
  // Recheck the roster after the break. Someone may have returned, or the
  // last person still due to act may have left.
  checkPerformer(room)
  revealIfComplete(room)
}

function clearFlow(room) {
  if (!room.flow) return
  delete room.flow
  setDeadline(room, 0)
}

function queueAdvance(room, now = Date.now()) {
  if (room.phase !== 'reveal' && room.phase !== 'final') return
  clearFlow(room)
  if (tiebreakPending(room)) return
  if (!room.autoSeconds || room.sharedPhone) return
  if (room.phase === 'final' && !room.queue?.length) return
  room.flow = newFlow(room.phase === 'final' ? 'queue' : 'next')
  if (crewShortage(room) === 'offline' || questionPending(room)) room.flow.held = true
  else setDeadline(room, now + room.autoSeconds * 1000)
}

// Keep one authoritative clock across Socket.IO rooms and polling workers.
// The lobby clock stays disarmed until everyone is ready. Reopen the check
// if a new player joins or a phone drops during those final three seconds.
export function refreshPresence(room, now = Date.now()) {
  if (checking(room)) {
    const delay = readyDelay(room)
    if (!!delay === !!room.endAt) return false
    setDeadline(room, delay ? now + delay : 0)
    return true
  }
  if (room.flow?.kind === 'next' && room.endAt && crewShortage(room) === 'offline') {
    room.flow.held = true
    setDeadline(room, 0)
    return true
  }
  if (room.phase !== 'play') return false
  if (room.missingPlayer) {
    const missing = room.players.find(p => p.id === room.missingPlayer)
    if (missing && missing.token !== null && !online(missing)) return false
    unpause(room, now)
    return true
  }
  if (room.pausedAt != null || !canPause(room) || !room.endAt || room.endAt <= now) return false
  const id = essentialPlayer(room)
  if (!id) return false
  const player = room.players.find(p => p.id === id)
  if (!player || player.token === null) return false
  if (online(player)) {
    delete room.skipPause
    return false
  }
  if (room.skipPause === id) return false
  pause(room, now)
  room.missingPlayer = id
  return true
}

function advanceFlow(room, now) {
  const {kind, restartPack} = room.flow
  if (refreshPresence(room, now) || !room.endAt) return
  clearFlow(room)
  if (kind === 'ready') {
    if (canStart(room)) hostAction(room, {type:'start',restartPack,chooseWord:true}, room.host)
  } else if (kind === 'next') {
    hostAction(room, {type:'next'}, room.host)
  } else if (kind === 'queue' && room.queue?.length) {
    const review = room.waiting?.length || room.players.some(p => p.token !== null && !online(p))
    hostAction(room, {type:'nextGame'}, room.host)
    // Let the host review new arrivals, media permissions and private packs
    // instead of starting an unexpected round on a guest's phone.
    if (!review && canStart(room) && !room.customPacks?.[room.game] &&
        !(room.game === 'intro' && room.playlist) && !['photo','soundbooth'].includes(room.game)) {
      startCheck(room, room.host, {}, true)
      refreshPresence(room, now)
    }
  }
}

function duration(room) {
  if (room.performance?.stealer) return secondsFor('flip', room.settings?.flip?.pace, 'steal') * 1000
  return secondsFor(room.game, room.settings?.[room.game]?.pace, room.card.stage, room.card.entries?.length) * 1000
}

function beginRound(room, startAt = Date.now(), replacement = false) {
  resetTurn(room)
  room.phase = 'play'
  if (replacement) room.replacement = true
  else room.round++
  if (room.game === 'flip') {
    // Let the next player take the phone and grant motion access before
    // starting the countdown. Don't deal a word until it ends.
    room.card = { stage: 'ready' }
    room.performance = { performer: room.order[room.round - 1], solved: 0, marks: [] }
    return
  }
  if (untimed(room.game)) {
    room.card = untimedDeals[room.game](room)
    return
  }
  if (room.game === 'relay') room.card = beginRelayLeg(room)
  else if (room.game === 'market') room.card = marketDeal(room)
  else if (room.game === 'circuit') room.card = circuitDeal(room)
  else if (room.game === 'edit') room.card = editDeal(room)
  else if (room.game === 'press') room.card = pressDeal(room)
  else if (room.game === 'train') room.card = trainDeal(room)
  else if (room.game === 'table') room.card = tableDeal(room)
  else if (room.game === 'vault') room.card = vaultDeal(room)
  else if (room.game === 'quiz' && replacement) room.card = deal(room)
  else if (room.game === 'setlist') room.card = setlistDeal(room)
  else if (room.game === 'plot') room.card = plotDeal(room)
  else if (room.game === 'wake') room.card = wakeDeal(room)
  else if (room.game === 'picture') room.card = pictureDeal(room)
  else if (room.game === 'shelf') room.card = shelfDeal(room)
  else if (room.game === 'tales') room.card = talesDeal(room)
  else if (room.game === 'callback') room.card = callbackDeal(room)
  else if (room.game === 'link') room.card = linkDeal(room)
  else if (room.game === 'brain') room.card = brainDeal(room)
  else if (room.game === 'receipt') room.card = receiptDeal(room)
  else if (room.game === 'potato') room.card = potatoDeal(room)
  else if (room.game === 'alibi') room.card = alibiDeal(room)
  else if (room.game === 'auction') room.card = auctionDeal(room)
  else if (room.game === 'story') room.card = storyDeal(room)
  else if (room.game === 'bill') room.card = billDeal(room)
  else if (room.game === 'dub') room.card = dubDeal(room)
  else if (room.game === 'taxi') room.card = taxiDeal(room)
  else if (room.game === 'poll') room.card = pollDeal(room)
  else if (room.game === 'intro') room.card = introDeal(room)
  else if (room.game === 'rank') room.card = rankDeal(room)
  else if (room.game === 'sky') room.card = skyDeal(room)
  else if (room.game === 'parcel') room.card = parcelDeal(room)
  else if (room.game === 'beacon') room.card = beaconDeal(room)
  else if (room.game === 'bags') room.card = bagsDeal(room)
  else if (room.game === 'shop') room.card = shopDeal(room)
  else if (room.game === 'cross') room.card = crossDeal(room)
  else if (['signal', 'interval', 'recall'].includes(room.game)) room.card = arcadeDeal(room)
  else if (room.game === 'draw') sketchDeal(room)
  else if (room.game === 'mime') room.card = takeGuestPrompt(room, room.order[room.round - 1]) ?? takeCustom(room) ?? deal(room)
  else room.card = takeCustom(room) ?? deal(room)
  if (room.game === 'quiz' || room.game === 'vault') {
    (room.questionsThisGame ??= []).push(questionKey(room.card.question))
  }
  if (['draw','mime','describe'].includes(room.game)) {
    const performer = room.order[room.round - 1]
    if (room.game === 'draw') room.drawer = performer
    else room.performance = { performer, solved: 0, marks: [] }
  }
  setDeadline(room, startAt + duration(room))
}

function startVote(room, now) {
  check(room.phase === 'play' && isOpeningStage(room), 'Voting isn’t available.')
  stopClock(room)
  if (openBallot(room)) setDeadline(room, now + duration(room))
  else revealRound(room)
}

function settleTiebreak(room, now = Date.now()) {
  finishTiebreak(room)
  setDeadline(room, 0)
  queueAdvance(room, now)
}

// A Worker invocation can arrive after several deadlines. Anchor subsequent
// legs at the previous deadline, so late polls don't lengthen the match.
export function advanceClock(room, now) {
  if (!room.endAt || room.pausedAt != null || now < room.endAt) return false
  if (room.tiebreak?.stage === 'answer') {
    settleTiebreak(room, now)
    return true
  }
  if (room.flow) {
    advanceFlow(room, now)
    return true
  }
  if (room.game === 'flip' && room.phase === 'reveal') {
    room.endAt = 0
    if (room.round < total(room)) beginRound(room)
    return true
  }
  if (room.phase !== 'play') return false
  while (room.phase === 'play' && room.endAt && now >= room.endAt) {
    if (room.game === 'flip' && room.card.stage === 'countdown') {
      const card = nextFlipCard(room, activeFlipId(room))
      if (!card) {
        room.performance.finished = true
        revealRound(room, room.endAt)
      } else {
        room.card = card
        setDeadline(room, room.endAt + duration(room))
      }
    }
    else if (isOpeningStage(room)) startVote(room, room.endAt)
    else revealRound(room, room.endAt)
  }
  return true
}

export function revealRound(room, now = Date.now()) {
  if (room.phase !== 'play' || room.pausedAt != null) return
  if (room.game === 'plot') finishChapter(room)
  if ((room.game === 'relay' || room.game === 'plot') && room.round < total(room)) return beginRound(room, now)
  stopClock(room)
  if (room.game === 'flip' && offerFlipSteal(room)) return
  // A late cloud poll anchors a new turn or retry at the last deadline.
  if (room.game === 'draw' && room.card?.stage === 'chooseWord') {
    if (!tooFewPlayers(room) && room.players.some(p => p.id === room.drawer && p.token !== null)) {
      chooseSketch(room)
      setDeadline(room, now + duration(room))
      return
    }
    // Never reveal any unchosen words if the artist leaves before picking.
    room.card = ''
  }
  if ((room.game === 'imposter' && offerSteal(room)) ||
      (room.game === 'dilemma' && startDebate(room)) ||
      (room.game === 'punchline' && startPlayoff(room)) ||
      (room.game === 'sky' && retrySky(room)) ||
      (room.game === 'parcel' && nextShift(room)) ||
      (room.game === 'shop' && nextShopPick(room)) ||
      (room.game === 'cross' && nextCrossTurn(room, total(room)))) {
    setDeadline(room, now + duration(room))
    return
  }
  room.phase = 'reveal'
  if (room.game === 'bank' || room.game === 'wake') room.card = {...room.card, launchAt:now + 320}
  if (room.pendingDraw) {
    room.history = { ...room.history, draw: room.pendingDraw }
    room.drawCard = room.pendingDraw.recent.at(-1)
    delete room.pendingDraw
  }
  room.endAt = 0
  prepareReview(room, total(room))
  finishScoring(room)
  adjustDifficulty(room)
  // Rotate automatically to the next player's untimed ready screen.
  // The host or guesser can hold the recap for a longer review.
  if (room.game === 'flip' && room.round < total(room)) setDeadline(room, now + 12_000)
  // A finished board or story goes straight to the final screen.
  if (untimed(room.game) || room.game === 'plot' || room.game === 'cross') {
    recordGame(room)
    room.phase = 'final'
  }
  queueAdvance(room, now)
}

function completesOnAnswers(room) {
  return room.phase === 'play' && room.pausedAt == null && !room.performance && !['clues', 'steal', 'chooseWord'].includes(room.card?.stage) &&
    !untimed(room.game) && !['setlist', 'plot', 'table', 'cross', 'beacon', 'potato'].includes(room.game)
}

const writingTitles = room => room.game === 'bill' && room.card?.stage === 'write'

// Socket.IO reports a page reload as a disconnect. Keep the missing
// answer pending briefly without claiming the player is still online.
// Cloud rooms already have a heartbeat grace period.
function waitForAnswer(room, player, droppedAt = Date.now()) {
  const remaining = droppedAt + 5500 - Date.now()
  const trading = room.game === 'table' && room.phase === 'play' && room.pausedAt == null
  if (remaining <= 0 || (!completesOnAnswers(room) && !trading) || writingTitles(room) || room.endAt <= Date.now() ||
    player.answer !== undefined || !eligible(room, player)) return
  const turn = position(room)
  const timer = setTimeout(() => {
    if (player.answerGrace !== timer) return
    delete player.answerGrace
    if (online(player) || position(room) !== turn || room.endAt <= Date.now()) return
    revealIfComplete(room)
    if (position(room) !== turn) publish(room)
  }, remaining).unref()
  player.answerGrace = timer
}

export function revealIfComplete(room) {
  if (room.phase !== 'play') return
  refreshPresence(room)
  if (room.pausedAt != null || room.phase !== 'play') return
  if (room.game === 'potato') {
    if (room.pausedAt == null && (tooFewPlayers(room) || !replaceHolder(room))) revealRound(room)
    return
  }
  if (room.game === 'auction') {
    if (sold(room)) revealRound(room)
    return
  }
  if (room.game === 'story' && room.card.stage === 'compose' &&
      !room.players.some(p => p.id === room.card.writer && p.token !== null)) {
    startVote(room, Date.now())
    return
  }
  if (room.game === 'imposter' && room.card.stage === 'steal') {
    if (!room.players.some(p => p.id === room.card.accused && p.token !== null)) revealRound(room)
    return
  }
  if (room.game === 'cross') {
    if (room.pausedAt == null && refreshCrossRoles(room)) revealRound(room)
    return
  }
  if (room.game === 'lens') {
    if (room.card.lens.tiles.every(tile => tile.stars !== undefined)) revealRound(room)
    return
  }
  if (room.game === 'mosaic') {
    if (room.card.mosaic.tiles.every((piece, i) => piece === i)) revealRound(room)
    return
  }
  if (room.game === 'table') {
    if (tableSettled(room)) revealRound(room)
    return
  }
  if (!completesOnAnswers(room)) return
  if (room.game === 'rank' && room.card.stage === 'revise' && !room.players.some(p => eligible(room, p))) {
    return revealRound(room)
  }
  // A director can reconnect until the writing deadline. An explicit
  // departure removes that obligation and lets a suggestion stand in.
  const waitForDirectors = writingTitles(room)
  const active = room.players.filter(p => (waitForDirectors || online(p) || p.answerGrace) && eligible(room, p))
  if ((!active.length && !waitForDirectors) || active.some(p => p.answer === undefined)) return
  if (room.game === 'market' && shouldRetry(room)) {
    setDeadline(room,Date.now()+duration(room))
    return
  }
  if (isOpeningStage(room)) startVote(room, Date.now())
  else revealRound(room)
}

function broadcastCanvas(room) {
  for (const seat of participants(room)) seat.socket?.emit('canvas', room.strokes)
  room.tv?.socket?.emit('canvas', room.strokes)
}

// Keep a bounded replay buffer for reconnecting clients. Echo only validated
// fields to other devices, not arbitrary data sent by the drawer.
export function ink({ room, seat }, event) {
  if (room.card?.stage === 'chooseWord') return
  if (room.phase !== 'play' || room.pausedAt != null || room.drawer !== playingSeat(room, seat).id || room.endAt <= Date.now() || isWaiting(room, seat)) return
  if ((room.clockRevision || event?.position != null) && event?.position !== position(room)) return
  const { op, stroke } = event ?? {}
  let update = { op }
  if (op === 'clear') {
    room.strokes = []
    room.pointCount = 0
  } else if (op === 'undo') {
    room.pointCount -= room.strokes.pop()?.points.length ?? 0
  } else {
    if (op !== 'start' && op !== 'add') return
    const points = op === 'start' ? stroke?.points : event.points
    if (!validPoints(points, 100)) return
    if (room.pointCount + points.length > 20_000) return
    if (op === 'start') {
      const { color, size } = stroke
      if (room.strokes.length >= 1000 || !validBrush(stroke)) return
      update.stroke = { color, size, points }
      room.strokes.push(update.stroke)
    } else {
      if (!room.strokes.length) return
      update.points = points
      room.strokes.at(-1).points.push(...points)
    }
    room.pointCount += points.length
  }
  for (const other of participants(room)) if (other !== seat) other.socket?.emit('ink', update)
  room.tv?.socket?.emit('ink', update)
  return true
}

function unbind(seat, reason) {
  clearTimeout(seat.grace)
  if (seat.socket) {
    seat.socket.data.session = null
    if (reason) seat.socket.emit('closed', reason)
    seat.socket = null
  }
}

function closeRoom(rooms, room, reason) {
  clearMedia(room)
  rooms.delete(room.code)
  room.tv?.close(reason)
  stopClock(room)
  clearTimeout(room.expiry)
  for (const seat of members(room)) unbind(seat, reason)
}

function refreshExpiry(rooms, room) {
  clearTimeout(room.expiry)
  const delay = room.host.socket ? 3 * 60 * 60_000 : hostTimeout(room)
  room.expiry = setTimeout(() => closeRoom(rooms, room, 'This room expired.'), delay).unref()
}

export function createRoom(game, history, action = {}) {
  // An unpicked room still has a valid game key for older clients, but
  // can't be started until the host explicitly chooses a game.
  if (action.unpicked === true) game = 'quiz'
  checkGame(game)
  const code = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')
  const host = { id: 'host', token: randomHex(24) }
  const room = { code, game, host, players: [], waiting: [], phase: 'lobby', round: 0, history: cleanHistory(history), lengths: {} }
  resetTurn(room)
  if (action.options?.family === true) room.family = true
  if (action.unpicked === true) room.unpicked = true
  else selectGame(room, game, action.options, host)
  if (action.options?.playHere === true) {
    hostAction(room, { type: 'playHere', name: cleanText(action.name, 16) || 'Host',
      avatar: action.avatar ?? 0, autoAvatar: action.autoAvatar === true }, host)
  }
  return room
}

function selectGame(room, game, options, seat) {
  checkGame(game)
  check(roomAllows(room, game), 'Choose a game in Family mode.')
  const { topics, difficulty, rounds, pace, lineup } = options ?? {}
  // Validate a preset and its queue before changing the current game.
  const candidate = { ...room, game, unpicked: false }
  if ([topics, difficulty, rounds, pace].some(value => value !== undefined)) {
    hostAction(candidate, {type:'configure', topics, difficulty, rounds, pace}, seat)
  }
  if (lineup !== undefined) editQueue(candidate, {type:'queue', games:lineup})
  if (candidate.settings) room.settings = candidate.settings
  if (candidate.lengths) room.lengths = candidate.lengths
  if (lineup !== undefined) room.queue = candidate.queue
  if (room.game !== game) delete room.guestDeck
  room.game = game
  delete room.unpicked
}

export function joinPlayer(room, action) {
  check(!room.sharedPhone, 'This game is sharing one phone. Join when the lobby reopens.')
  const reserved = [...room.players, ...(room.waiting ?? [])].filter(p => p.token !== null)
  const name = cleanText(action.name, 16)
  const retryId = action.type === 'join' && typeof action.attempt === 'string' && /^[a-f0-9]{48}$/.test(action.attempt) ? action.attempt : null
  // A phone may retry after its first reply was lost. Match only the same
  // short-lived private receipt. A name alone can never recover a seat.
  if (retryId) {
    const now = Date.now()
    const retry = reserved.find(p => p.joinReceipt?.id === retryId && p.joinReceipt.until > now &&
      p.name === name && !seatExpired(room, p, now))
    if (retry) {
      cancelAnswerGrace(retry)
      unbind(retry, 'This seat opened on another device.')
      return retry
    }
  }
  check(!room.locked || action.type === 'playHere', 'This room is locked. Ask the host to unlock it, then try again.')
  check(reserved.length < 12, 'This room is full.')
  const { avatar } = action
  check(name, 'Enter a name of up to 16 characters.')
  check(!reserved.some(p => p.name.toLowerCase() === name.toLowerCase()), 'That name is taken. Try another.')
  check(Number.isInteger(avatar) && avatar >= 0 && avatar < 12, 'Choose an avatar.')
  // Keep deliberate choices. Assign an unused symbol when left on automatic.
  const free = action.autoAvatar === true ?
    Array.from({length:12}, (_, i) => i).filter(i => reserved.every(p => p.avatar !== i)) : []
  const seat = { id: randomHex(8), token: randomHex(24), name,
    avatar: free.length ? free[randomInt(free.length)] : avatar, score: 0, gain: 0 }
  if (retryId) seat.joinReceipt = { id: retryId, until: Date.now() + lobbyGrace }
  if (liveSpotted(room)) spottedJoin(seat, room.card.pool)
  assignClub(room, seat)
  if (openRoster(room)) room.players.push(seat)
  else (room.waiting ??= []).push(seat)
  return seat
}

function enter(rooms, socket, action) {
  check(!socket.data.tvOnly, 'The TV is display only.')
  check(!socket.data.session, 'Leave the current room first.')
  let room, seat
  if (action.type === 'create') {
    check(rooms.size < 1000, 'All rooms are busy. Please try again later.')
    do room = createRoom(action.game, action.history, action)
    while (rooms.has(room.code))
    seat = room.host
    rooms.set(room.code, room)
  } else {
    room = rooms.get(cleanText(action.code, 4).toUpperCase())
    check(room, 'Room not found. Check the code and try again.')
    if (action.type === 'resume') {
      seat = members(room).find(p => p.token && p.token === action.token)
      check(seat && !seatExpired(room, seat, Date.now()), 'Your seat is no longer available.')
      cancelAnswerGrace(playingSeat(room, seat))
      unbind(seat, 'This seat opened on another device.')
    } else {
      seat = joinPlayer(room, action)
    }
  }
  seat.socket = socket
  delete seat.seenAt
  if (seat === room.host && seat.playerId) playingSeat(room, seat).connected = true
  socket.data.session = { room, seat }
  if (room.host.socket) refreshExpiry(rooms, room)
  return { room, seat }
}

function removePlayer(room, seat) {
  forgetGuestCards(room, seat)
  if (room.offer?.id === seat.id) delete room.offer
  if (isDisplay(seat)) {
    room.displays = room.displays.filter(viewer => viewer !== seat)
    clearTimeout(seat.grace)
    return
  }
  forgetPostcards(room, seat)
  if (liveSpotted(room)) archiveSpotted(room, seat)
  delete seat.seenQuiz
  delete seat.seenDraw
  delete seat.seenWords
  if (room.game === 'buzzer' && room.phase === 'play') removeBuzz(room, seat.id)
  if (room.remote === seat.id) room.remote = undefined
  if (isWaiting(room, seat)) room.waiting = room.waiting.filter(p => p !== seat)
  else room.players = room.players.filter(p => p !== seat)
  clearTimeout(seat.grace)
}

// Workers check seenAt on every request. Socket.IO needs a timer, including
// when an offline seat returns from a match with some grace remaining.
function scheduleRemoval(room, seat) {
  if (!Object.hasOwn(room.host, 'socket') || seat.id === room.host.playerId) return
  clearTimeout(seat.grace)
  seat.grace = setTimeout(() => {
    if (online(seat) || (!openRoster(room) && !isWaiting(room, seat) && !isDisplay(seat))) return
    removePlayer(room, seat)
    publish(room)
  }, Math.max(0, seatDeadline(room, seat) - Date.now())).unref()
}

function returnFromRest(player, now) {
  delete player.resting
  // Give a sleeping guest a full lobby grace period. Keep the real
  // heartbeat so a cloud poll won't count the absent player as online.
  if (!online(player)) player.lobbyUntil = now + lobbyGrace
}

function setResting(room, seat, { id, resting }) {
  check(room.phase === 'lobby', 'Choose whether to sit out in the lobby.')
  check(typeof resting === 'boolean', 'Choose whether to sit out.')
  if (id !== undefined) check(seat === room.host && !seat.playerId, 'Only the TV host can change another seat.')
  const player = id === undefined ? seat : room.players.find(p => p.id === id)
  check(player !== room.host, 'The host can’t sit out.')
  check(player && player.token !== null && room.players.includes(player), 'That player isn’t in the lobby.')
  check(player.id !== room.remote, 'Take the remote back first.')
  if (!!player.resting === resting) return
  if (resting) {
    player.resting = true
    delete player.postcard
  }
  else returnFromRest(player, Date.now())
  if (!online(player)) scheduleRemoval(room, player)
}

function prepareRoster(room, starting) {
  const now = Date.now()
  delete room.tiebreak
  const returning = room.phase !== 'lobby'
  room.phase = 'lobby'
  // Only guests coming back from a game have used their break. A lobby
  // refresh or a change of game must leave pending requests intact.
  for (const p of room.waiting ?? []) {
    if (p.resting && !seatExpired(room, p, now)) returnFromRest(p, now)
    room.players.push(p)
  }
  room.waiting = []
  for (const p of room.players) {
    if (returning && !online(p) && !p.resting) p.lobbyUntil = now + lobbyGrace
    if (p.token === null || (!online(p) && seatExpired(room, p, now))) {
      removePlayer(room, p)
      continue
    }
    // Don't deal a role to a disconnected phone, or discard its place
    // and game-night wins. Drop-in games can accept it immediately.
    if (starting && !online(p) && !untimed(room.game)) {
      p.resting = true
      if (room.remote === p.id) room.remote = undefined
    }
    if (!online(p)) scheduleRemoval(room, p)
    p.score = 0
    delete p.matchStats
    if (!room.sharedPhone) assignClub(room, p)
  }
  // Move the original seat objects before dealing roles or making a
  // rotation. Their tokens, sockets and game-night records stay intact.
  if (starting) {
    delete room.postcards
    for (const p of room.players) delete p.postcard
    room.waiting = room.players.filter(p => p.resting)
    room.players = room.players.filter(p => !p.resting)
  }
}

function tooFewPlayers(room) {
  return room.players.filter(p => p.token !== null).length < games[room.game].min
}

function checkPerformer(room) {
  if (!rotates(room.game) || room.phase !== 'play' || room.pausedAt != null) return
  const performer = room.performance?.stealer ?? room.order[room.round - 1]
  const tooFew = tooFewPlayers(room)
  if (!tooFew && room.players.some(p => p.id === performer && p.token !== null)) return
  // Leave guesses open if a story or pitch has been delivered, or the
  // featured player locked in the target before leaving the room.
  if (!tooFew && ['tales', 'jobs'].includes(room.game) && room.card.stage === 'vote') return
  if (!tooFew && ['mood', 'spotlight'].includes(room.game) &&
    room.players.some(p => p.id === performer && p.answer !== undefined)) return
  // An absent editor gets an automatic edit before the vote or reveal.
  if (room.game === 'edit' && room.card.stage === 'edit') startVote(room, Date.now())
  if (room.game !== 'edit' || tooFew) revealRound(room)
}

export function leavePlayer(room, seat) {
  forgetGuestCards(room, seat)
  if (isDisplay(seat)) return removePlayer(room, seat)
  if (room.offer?.id === seat.id) delete room.offer
  withdrawMedia(room, seat)
  if (room.cameos) room.cameos = room.cameos.filter(entry => entry.artist !== seat.id)
  // Preserve the roster during matches: past votes and artwork refer to it.
  seat.token = null
  delete seat.skipped
  delete seat.seenQuiz
  delete seat.seenDraw
  delete seat.seenWords
  if (room.remote === seat.id) room.remote = undefined
  if (openRoster(room) || isWaiting(room, seat)) removePlayer(room, seat)
  // A temporarily disconnected artist or performer keeps their place in the
  // rotation. Only an explicit departure removes a future turn.
  else if (rotates(room.game)) {
    if (tooFewPlayers(room)) room.order.length = room.round
    else room.order = room.order.filter((id, i) => i < room.round || id !== seat.id)
    checkPerformer(room)
  }
}

function depart(rooms, { room, seat }, leaving) {
  unbind(seat, leaving ? 'You left the room.' : undefined)
  if (seat === room.host) {
    if (leaving) closeRoom(rooms, room, 'The host ended the room.')
    else {
      refreshExpiry(rooms, room)
      if (seat.playerId) {
        const player = playingSeat(room, seat)
        seat.seenAt = Date.now()
        player.connected = false
        waitForAnswer(room, player)
        revealIfComplete(room)
        publish(room)
      }
    }
    return
  }
  const waiting = isWaiting(room, seat)
  if (leaving) leavePlayer(room, seat)
  else {
    seat.seenAt = Date.now()
    if (openRoster(room) || waiting || isDisplay(seat)) scheduleRemoval(room, seat)
    else waitForAnswer(room, seat)
  }
  if (!waiting) revealIfComplete(room)
  publish(room)
}

function hostAction(room, action, seat) {
  if (room.tiebreak?.stage === 'answer' && ['start','nextGame','game'].includes(action.type)) {
    check(false, 'Finish sudden death first.')
  }
  switch (action.type) {
    case 'tournament':
      return editTournament(room, action)
    case 'decideTie':
      if (action.request === 'start') {
        const delay = startTiebreak(room)
        setDeadline(room, Date.now() + delay)
      } else if (action.request === 'keep') {
        keepTie(room)
        queueAdvance(room)
      } else if (action.request === 'reveal') settleTiebreak(room)
      else check(false, 'Choose whether to break the tie.')
      return
    case 'checkReady': {
      const pack = room.customPacks?.quiz
      if (room.game === 'quiz' && pack?.mode === 'only') {
        check(action.restartPack === true || pack.used.length < pack.cards.length,
          'Every question has been played. Choose Replay pack to start over.')
      }
      startCheck(room, playingSeat(room, seat), action)
      delete room.offer
      refreshPresence(room)
      break
    }
    case 'cancelReady':
      check(checking(room), 'The ready check has ended.')
      clearFlow(room)
      break
    case 'overrideReady':
      check(checking(room) && !room.endAt && canStart(room), 'Wait for enough players to join.')
      room.flow.force = 'host'
      refreshPresence(room)
      break
    case 'autoAdvance':
      check([0,6,10,15].includes(action.seconds), 'Choose a delay between rounds.')
      room.autoSeconds = action.seconds
      queueAdvance(room)
      break
    case 'reviewQuestion': {
      const resume = !room.flow?.held || room.questionReview?.resume || action.resume === true
      decideReview(room, action.decision)
      if (action.decision === 'replace') beginRound(room, Date.now(), true)
      else if (resume) queueAdvance(room)
      break
    }
    case 'reviewMatches':
      reviewMatches(room, action)
      if (room.flow && room.endAt) {
        room.flow.held = true
        setDeadline(room, 0)
      }
      break
    case 'holdAdvance':
      check(room.flow && !checking(room) && typeof action.held === 'boolean', 'There’s no automatic advance.')
      if (action.held) {
        room.flow.held = true
        setDeadline(room, 0)
      } else queueAdvance(room)
      break
    case 'lock':
      check(typeof action.locked === 'boolean', 'Choose whether to allow new players.')
      room.locked = action.locked
      break
    case 'errands':
      return toggleErrands(room, action.enabled)
    case 'tvDistance':
      check(typeof action.enabled === 'boolean', 'Choose a display size.')
      room.tvDistance = action.enabled
      break
    case 'playlist':
      check(!room.family, 'Family mode uses the included tracks.')
      return setPlaylist(room, seat, action.titles)
    case 'playHere': {
      check(room.phase === 'lobby', 'Return to the lobby to join as a player.')
      check(!room.host.playerId, 'You’re already playing on this device.')
      const player = joinPlayer(room, action)
      delete player.token
      player.connected = true
      room.host.playerId = player.id
      room.remote = player.id
      break
    }
    case 'screenOnly': {
      check(room.phase === 'lobby', 'Return to the lobby to switch to screen only.')
      const player = playingSeat(room, room.host)
      check(player !== room.host, 'This device is already screen only.')
      removePlayer(room, player)
      delete room.host.playerId
      break
    }
    case 'pause': return pause(room)
    case 'unpause': return unpause(room)
    case 'queue':
      editQueue(room, action)
      if (room.phase === 'final') queueAdvance(room)
      break
    case 'remote': {
      check(room.phase === 'lobby', 'Return to the lobby to hand over the remote.')
      check(!room.host.playerId, 'Switch to screen only before handing over the remote.')
      const recipient = room.players.find(player => player.id === action.id)
      check(!recipient?.resting, 'Bring that player back in before giving them the remote.')
      check(action.id === null || (recipient && online(recipient)), 'Choose a connected player.')
      room.remote = recipient?.id
      break
    }
    case 'game': {
      check(room.phase === 'lobby', 'Return to the lobby to change games.')
      return selectGame(room, action.game, action.options, seat)
    }
    case 'configure': {
      check(room.phase === 'lobby', 'Return to the lobby to change game settings.')
      validateGuestMode(room, action)
      const { game } = room
      const { rounds, pace, topics, accuracyOnly, widen, columns, randomCategory, difficulty } = action
      if (difficulty !== undefined) {
        check(deckKey(game) === 'quiz' && (difficulty === 'mixed' || difficulty === 'adaptive' || difficulties.includes(difficulty)),
          'Choose Easy, Medium, Hard or Mixed.')
      }
      if (randomCategory !== undefined) {
        check(['quiz','vault','identity','imposter','intro','mood','draw','flip','brain','auction','potato','receipt'].includes(game) && typeof randomCategory === 'boolean' &&
          (!randomCategory || !topics?.length), 'Choose either random or specific categories.')
      }
      if (columns !== undefined) {
        const sizes = game === 'mosaic' ? [6, 9, 12] : game === 'lens' ? [3, 4, 5] : game === 'picture' ? [3, 4] : []
        check(sizes.includes(columns), 'Choose a puzzle size.')
      }
      if (widen !== undefined) check(typeof widen === 'boolean', 'Choose a question preference.')
      if (accuracyOnly !== undefined) check(typeof accuracyOnly === 'boolean', 'Choose a scoring mode.')
      if (rounds !== undefined) check(games[game].lengths.includes(rounds), 'Choose one of the available lengths.')
      if (pace !== undefined) check(paceOptions.some(option => option.value === pace), 'Choose a timer.')
      if (topics !== undefined) check(validTopics(game, topics) &&
        (!room.family || topics.every(name => isFamilyTopic(game, name))), 'Select available topics.')
      const settings = { ...room.settings?.[game] }
      for (const [key, owner] of Object.entries(toggles)) {
        if (action[key] === undefined) continue
        check(game === owner && typeof action[key] === 'boolean',
          'Choose a setting for this game.')
        settings[key] = action[key]
      }
      if (action.closeWords !== undefined) {
        check(game === 'imposter' && typeof action.closeWords === 'boolean', 'Choose an Imposter mode.')
        if (action.closeWords && action.custom === undefined && room.customPacks?.imposter) {
          check(room.customPacks.imposter.cards.every(card => card.other), 'Add a second word to every card or choose Classic.')
        }
        settings.closeWords = action.closeWords
      }
      if (action.wordGrid !== undefined) {
        check(!room.family, 'Family mode uses the included word grids.')
        check(game === 'cross', 'Choose Word Crossing to set a grid.')
        settings.wordGrid = customGrid(action.wordGrid)
      }
      if (action.custom !== undefined) {
        check(!room.family, 'Family mode uses the included cards.')
        check(action.custom && typeof action.custom === 'object', 'Choose a set of cards.')
        configureCustom(room, action.custom, seat, settings.closeWords)
      }
      if (game === 'quiz' && action.restartPack === true && room.customPacks?.quiz) {
        room.customPacks.quiz.used = []
        room.customPacks.quiz.builtinNext = false
      }
      if (rounds !== undefined) room.lengths = { ...room.lengths, [game]: rounds }
      if (accuracyOnly !== undefined) room.accuracyOnly = accuracyOnly
      if (columns !== undefined) settings.columns = columns
      if (widen !== undefined) settings.widen = widen
      if (difficulty !== undefined) settings.difficulty = difficulty
      if (pace !== undefined) settings.pace = pace
      if (randomCategory !== undefined) settings.randomCategory = randomCategory
      if (randomCategory) settings.topics = []
      if (topics?.length) settings.randomCategory = false
      if (topics !== undefined) settings.topics = [...new Set(topics)]
      if (action.guestCards !== undefined) setGuestMode(room, action.guestCards)
      room.settings = { ...room.settings, [game]: settings }
      break
    }
    case 'kick': {
      const player = room.players.find(p => p.id === action.id)
      check(room.phase === 'lobby' && player, 'That player isn’t in the lobby.')
      check(player.id !== room.host.playerId, 'Switch to screen only to stop playing.')
      unbind(player, 'The host removed you from the room.')
      removePlayer(room, player)
      break
    }
    case 'nextGame':
    case 'lobby':
    case 'start': {
      if (action.type === 'nextGame') {
        room.game = nextGame(room)
        delete room.unpicked
        clearNominations(room)
      }
      if (action.type === 'start') {
        check(!room.unpicked, 'Choose a game first.')
        check(roomAllows(room, room.game), 'Choose a game in Family mode.')
        check(room.phase === 'lobby' || room.phase === 'final', 'This game has already started.')
        check(!room.waiting?.length, 'Players are waiting. Review them in the lobby first.')
        if (action.sharedNames !== undefined) {
          room.players = sharedPlayers(room, seat, action.sharedNames)
          room.sharedPhone = true
        }
        const min = games[room.game].min
        check(room.players.filter(ready).length >= min, `You need at least ${min} player${min === 1 ? '' : 's'}.`)
        if (room.game === 'quiz') beginQuiz(room, action.restartPack === true)
        // Existing clients expect a drawable word on the first frame.
        // New hosts request the picker unless they chose instant draws.
        if (room.game === 'draw' && action.chooseWord === true && room.settings?.draw?.chooseWord == null) {
          room.settings = { ...room.settings, draw: { ...room.settings?.draw, chooseWord: true } }
        }
        if (action.widen === true && deckKey(room.game) === 'quiz') {
          room.settings = {...room.settings, [room.game]: {...room.settings?.[room.game], widen: true}}
        }
      }
      if (room.sharedPhone && action.type !== 'start') {
        room.players = []
        delete room.sharedPhone
      }
      prepareRoster(room, action.type === 'start')
      if (action.type !== 'start' || room.sharedPhone) delete room.guestDeck
      else if (room.guestDeck) {
        const active = new Set(room.players.map(p => p.id))
        room.guestDeck.entries = room.guestDeck.entries.filter(entry => active.has(entry.owner))
      }
      room.round = 0
      room.finishers = undefined
      room.facts = undefined
      room.order = undefined
      room.partners = undefined
      room.flipTeams = undefined
      room.relay = undefined
      room.usedTargets = undefined
      room.lastRules = undefined
      room.questionsThisGame = undefined
      delete room.adaptive
      delete room.challenges
      room.reads = undefined
      room.team = undefined
      room.regatta = undefined
      room.vault = undefined
      room.setlist = undefined
      room.chapters = undefined
      room.callback = undefined
      room.shelfKinds = undefined
      room.billTeams = undefined
      room.recap = undefined
      room.activeCategory = undefined
      if (action.type !== 'start') resetTurn(room)
      else {
        for (const p of room.players) if (p.nomination === room.game) delete p.nomination
        chooseCategory(room, total(room))
        room.gameInstance = randomHex(12)
        if (rotates(room.game)) {
          const ids = room.players.map(p => p.id)
          room.order = room.sharedPhone ? ids : shuffle(ids)
          if (room.game === 'flip') startFlipRelay(room)
        }
        beginRound(room)
      }
      break
    }
    case 'extend':
      check(room.phase === 'play' && room.endAt > Date.now(), 'There’s no active timer.')
      check(!room.performance?.stealer, 'Steals have a fixed timer.')
      check(room.game !== 'flip' || !room.card.stage, 'Wait for the first word.')
      check((room.extensions ?? 0) < 4, 'You’ve already added two minutes to this timer.')
      room.extensions = (room.extensions ?? 0) + 1
      setDeadline(room, room.endAt + extensionMs)
      break
    case 'vote':
      startVote(room, Date.now())
      break
    case 'reveal':
      check(room.phase === 'play', 'There’s no active round.')
      check(!isOpeningStage(room), 'Finish the first stage before revealing the results.')
      revealRound(room)
      break
    case 'showChain':
      showChain(room, action)
      break
    case 'next':
      check(room.phase === 'reveal', 'Reveal the results first.')
      check(!questionPending(room), 'Review the challenged answer first.')
      if (room.round === total(room)) {
        stopClock(room)
        room.endAt = 0
        delete room.questionReview
        delete room.challenges
        recordGame(room)
        clearMedia(room)
        finishGuestCards(room)
        room.phase = 'final'
        queueAdvance(room)
      }
      else beginRound(room)
      break
    default:
      throw new InvalidAction('Unknown action.')
  }
}

function perform(room, seat, { round, turnIndex, solved }) {
  const turn = room.performance
  check(room.phase === 'play' && room.round === round && room.endAt > Date.now(), 'This turn has ended.')
  const player = room.game === 'flip' ? flipPlayer(room, seat) : seat
  check(turn && player && (turn.stealer ?? turn.performer) === player.id, 'Only the current performer can mark a card.')
  check(room.game !== 'flip' || !room.card.stage, 'Wait for the first word.')
  check(turnIndex === turn.marks.length + (turn.stealer ? 2 : 1), 'That card has already been marked.')
  check(typeof solved === 'boolean', 'Choose solved or pass.')
  if (turn.stealer) {
    turn.stealResult = { word: room.card.word, solved }
    return revealRound(room)
  }
  turn.marks.push({ word: room.card.word, solved })
  if (solved) {
    turn.solved++
    player.gain += room.game === 'flip' ? 1 : 250
  }
  // Deal the next prompt without restarting the shared, extendable timer.
  const next = room.game === 'flip' ? nextFlipCard(room, player.id) : takeGuestPrompt(room, player.id) ?? takeCustom(room) ?? deal(room)
  if (room.game === 'flip' && !next) {
    turn.finished = true
    return revealRound(room)
  }
  room.card = next
}

function setPosterConsent(room, player, allow) {
  check(typeof allow === 'boolean', 'Choose whether to allow posters.')
  check(room.players.includes(player) && player.token !== null, 'Only players can share their work.')
  if (room.game === 'draw') {
    check(room.phase === 'reveal' && room.drawer === player.id, 'Only the artist can share this sketch at reveal.')
    room.posterOK = allow
    return
  }
  check(room.game === 'relay' && (room.phase === 'reveal' || room.phase === 'final') &&
    room.relay.order.includes(player.id), 'The relay gallery isn’t open.')
  const permissions = room.relay.allowPosters ??= {}
  if (allow) permissions[player.id] = true
  else delete permissions[player.id]
}

export function playAction(room, seat, action) {
  check(!isDisplay(seat), 'This screen is display only.')
  check(!isWaiting(room, seat), 'Wait for the host to open the lobby.')
  // Phone and TV can advance at the same moment. Ignore stale button presses.
  if (action.position != null || action.type === 'cross' || action.type === 'aim' || action.type === 'tagBag' ||
      action.type === 'challengeQuestion' || action.type === 'reviewQuestion' ||
      (room.replacement && ['answer','next','vote','reveal'].includes(action.type)) ||
      action.type === 'tiebreakAnswer' || action.type === 'decideTie' ||
      (room.game === 'shop' && ['answer', 'reveal', 'next'].includes(action.type)) ||
      (['potato','story'].includes(room.game) && action.type === 'answer') ||
      (room.clockRevision && ['story', 'taleLie', 'title', 'matchPosters'].includes(action.type))) {
    check(action.position === position(room), 'The game has moved on.')
  }
  if (room.pausedAt != null) {
    check(['unpause','lobby','lock','tvDistance','offerHost','answerHost'].includes(action.type), 'The game is paused.')
  }
  const player = playingSeat(room, seat)
  if (checking(room)) {
    check(['ready','cancelReady','overrideReady','tvDistance','lock','autoAdvance'].includes(action.type),
      'Cancel the ready check before changing the room.')
  }
  if (action.type === 'offerHost') {
    inviteHost(room, seat, action.id)
    if (room.offer && room.flow?.kind === 'queue') {
      room.flow.held = true
      setDeadline(room, 0)
    }
    return
  }
  if (action.type === 'answerHost') return answerHost(room, seat, action)
  if (action.type === 'challengeQuestion') {
    challengeQuestion(room, seat)
    if (room.flow?.kind === 'next' && room.endAt) {
      room.questionReview.resume = true
      room.flow.held = true
      setDeadline(room, 0)
    }
    return
  }
  if (action.type === 'ready') {
    acknowledge(room, player, action.ready)
    refreshPresence(room)
    return
  }
  if (action.type === 'dealErrand' || action.type === 'completeErrand') return changeErrand(room, player, action)
  if (action.type === 'postcard') return makePostcard(room, player, action, ready)
  if (action.type === 'wave') {
    check(room.phase === 'lobby' && room.players.includes(player) && !player.resting, 'Wave from the lobby.')
    const now = Date.now()
    check(!(player.waveUntil > now), 'Your wave is still showing.')
    player.waveUntil = now + 2800
    return
  }
  if (action.type === 'freshQuiz') return setFreshQuiz(room, seat, action.seen)
  if (action.type === 'freshDraw') return setFreshDraw(room, seat, action)
  if (action.type === 'freshWords') return setWordHints(room, seat, action, validWordIds)
  if (action.type === 'guestCards') return submitGuestCards(room, player, action)
  if (action.type === 'tiebreakAnswer') {
    if (submitTiebreak(room, player, action.value)) settleTiebreak(room)
    return
  }
  if (action.type === 'openClue') return openClue(room, player, action)
  if (action.type === 'steal') {
    stealWord(room, player, action)
    return revealRound(room)
  }
  if (action.type === 'chooseWord') {
    check(room.game === 'draw' && room.phase === 'play' && room.card?.stage === 'chooseWord' &&
      room.round === action.round && room.endAt > Date.now(), 'The artist has a word already.')
    check(room.drawer === player.id && player.token !== null, 'Only the artist can choose a word.')
    check(Number.isInteger(action.index), 'Pick one of your words.')
    chooseSketch(room, action.index)
    setDeadline(room, Date.now() + duration(room))
    return
  }
  if (action.type === 'cameo') return setCameo(room, player, action.allow)
  if (action.type === 'posterOK') return setPosterConsent(room, player, action.allow)
  if (action.type === 'selectPrint') return selectPrint(room, player, action.index)
  if (action.type === 'profile') {
    check(room.phase === 'lobby' && room.players.includes(player), 'Edit your name in the lobby.')
    const name = cleanText(action.name,16)
    check(name, 'Enter a name of up to 16 characters.')
    check(!room.players.some(p => p !== player && p.name.toLowerCase() === name.toLowerCase()), 'That name is taken. Try another.')
    check(Number.isInteger(action.avatar) && action.avatar >= 0 && action.avatar < 12, 'Choose an icon.')
    player.name = name
    player.avatar = action.avatar
    return
  }
  if (action.type === 'rest') return setResting(room, seat, action)
  if (action.type === 'nominate') return nominate(room, player, action.game)
  if (action.type === 'skipTonight') return skipTonight(room, player, action.game)
  if (action.type === 'perform') return perform(room, player, action)
  if (action.type === 'flipFix' || action.type === 'flipHold') {
    check(room.game === 'flip' && room.phase === 'reveal' && action.round === room.round, 'This turn is closed.')
    if (action.type === 'flipFix') correctFlip(room, player, action)
    else check(seat === room.host || seat.id === room.remote || flipPlayer(room, player) ||
      flipPlayer(room, player, room.performance.performer), 'Only the host or guesser can hold the recap.')
    if (room.flow) room.flow.held = true
    stopClock(room)
    room.endAt = 0
    return
  }
  if (action.type === 'flipReady') {
    check(room.game === 'flip' && room.phase === 'play' && room.round === action.round &&
      room.card.stage === 'ready' && flipPlayer(room, player), 'Wait for your turn.')
    room.card.stage = 'countdown'
    setDeadline(room, Date.now() + 3000)
    return
  }
  if (action.type === 'taleLie') return taleLie(room, player, action)
  if (action.type === 'spot') return spottedMove(room, player, action)
  if (action.type === 'aim') {
    if (aimBeacon(room, player, action)) revealRound(room)
    return
  }
  if (action.type === 'tagBag') {
    const result = tagBag(room, player, action)
    revealIfComplete(room)
    return result
  }
  if (action.type === 'song') return songMove(room, player, action)
  if (action.type === 'buzz') return buzzerMove(room, player, action)
  if (action.type === 'cross') {
    if (crossMove(room, player, action)) revealRound(room)
    else setDeadline(room, Date.now() + duration(room))
    return
  }
  if (action.type === 'title' || action.type === 'matchPosters') {
    billMove(room, player, action)
    revealIfComplete(room)
    return
  }
  if (action.type === 'story') {
    if (storyMove(room, player, action)) revealRound(room)
    return
  }
  if (action.type === 'uncover') {
    const result = uncover(room, player, action)
    // A third miss also opens the tile and can finish the board.
    revealIfComplete(room)
    return result
  }
  if (action.type === 'swap') {
    const result = mosaicMove(room, player, action)
    if (result.correct) revealIfComplete(room)
    return result
  }
  if (action.type === 'table') {
    tableMove(room, player, action)
    revealIfComplete(room)
    return
  }
  if (action.type === 'relay' || (room.game === 'relay' && action.type === 'answer')) {
    contribute(room, player, action)
    revealIfComplete(room)
    return
  }
  if (action.type === 'answer') {
    check(player !== room.host, 'Join on a phone to play.')
    const result = submit(room, player, action)
    if (room.game === 'auction' && action.value !== 0 && room.endAt < Date.now()+3000) {
      // The lot has a hard bid ceiling, so these final calls are bounded.
      setDeadline(room, Date.now()+3000)
    }
    revealIfComplete(room)
    return result
  }
  const remote = seat.id === room.remote && controls.has(action.type)
  check(seat === room.host || remote, 'Only the host can do that.')
  hostAction(room, action, seat)
}

function act(rooms, socket, action, ack) {
  check(action && typeof action.type === 'string', 'Invalid action.')
  if (['create', 'join', 'resume'].includes(action.type)) {
    const { room, seat } = enter(rooms, socket, action)
    ack({ ok: true, code: room.code, token: seat.token })
    publish(room)
    if (!isWaiting(room, seat) && room.game === 'draw') socket.emit('canvas', room.strokes)
    return
  }
  check(socket.data.session, 'Join a room first.')
  const { room, seat } = socket.data.session
  if (action.type === 'leave' || action.type === 'end') {
    check(action.type === 'leave' || seat === room.host, 'Only the host can end the room.')
    ack({ ok: true })
    depart(rooms, { room, seat }, true)
    return
  }
  const timeout = hostTimeout(room)
  const result = playAction(room, seat, action)
  ack({ ok: true, ...result })
  if (room.host.socket || timeout !== hostTimeout(room)) refreshExpiry(rooms, room)
  if (action.type === 'swap' && !result.correct) return
  if (privateAction(action.type)) {
    socket.emit('state', socketState(room, seat))
    return
  }
  publish(room)
  if (room.game === 'draw' && ['start', 'next', 'lobby'].includes(action.type)) broadcastCanvas(room)
}

export function attachRooms(io) {
  const rooms = new Map()
  attachScreens(io, socketState, randomHex)
  io.httpServer?.once('close', () => {
    for (const room of rooms.values()) closeRoom(rooms, room)
  })
  io.on('connection', socket => {
    let since = Date.now(), actions = 0, strokes = 0, syncs = 0
    function tick() {
      if (Date.now() - since >= 1000) {
        since = Date.now()
        actions = strokes = syncs = 0
      }
    }
    socket.on('action', (action, callback) => {
      const ack = typeof callback === 'function' ? callback : () => {}
      try {
        tick()
        check(++actions <= 30, 'Please slow down and try again.')
        act(rooms, socket, action, ack)
      } catch (error) {
        if (!(error instanceof InvalidAction)) throw error
        ack({ ok: false, error: error.message })
      }
    })
    socket.on('ink', data => {
      tick()
      if (socket.data.session && ++strokes <= 240) ink(socket.data.session, data)
    })
    socket.on('pulse', callback => {
      if (socket.data.session && typeof callback === 'function') callback()
    })
    // Mirror the host's playhead, never a command to play audio on other devices.
    socket.on('sound:cue', request => {
      tick()
      const {room,seat} = socket.data.session ?? {}
      if (!room || seat !== room.host || room.game !== 'soundbooth' || room.card?.stage !== 'vote' ||
          room.pausedAt != null || !['play','reveal'].includes(room.phase) || ++actions > 30 ||
          request?.instance !== room.gameInstance || request.round !== room.round) return
      const {index,instance,round} = request
      if (index !== -1 && (!Number.isInteger(index) || !room.card.entries[index])) return
      for (const viewer of participants(room)) {
        if (viewer !== seat) viewer.socket?.volatile.emit('sound:cue',{index,instance,round})
      }
      room.tv?.socket?.volatile.emit('sound:cue',{index,instance,round})
    })
    for (const [channel,game] of [['photo:read','photo'],['sound:read','soundbooth']]) {
      socket.on(channel, (request, callback) => {
        if (typeof callback !== 'function') return
        tick()
        const { room, seat } = socket.data.session ?? socket.data.tv ?? {}
        callback(room?.game === game && !isWaiting(room, seat) && ++syncs <= 5 ? mediaAlbum(room, request) : null)
      })
    }
    socket.on('sync', () => {
      tick()
      const { room, seat } = socket.data.session ?? socket.data.tv ?? {}
      if (room?.game === 'draw' && !isWaiting(room, seat) && ++syncs <= 5) socket.emit('canvas', room.strokes)
    })
    socket.on('disconnect', () => {
      if (socket.data.session) depart(rooms, socket.data.session, false)
    })
  })
}
