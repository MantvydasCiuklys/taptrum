import { adjustDifficulty, difficulties, selectedDifficulty } from './quiz.mjs'
import { decodeDraws } from '../shared/quiz-codec.mjs'
import { countsDouble, games, hasSpeedBonus } from '../shared/games.mjs'
import { highlightPages } from '../shared/highlights.mjs'
import { cheerGap, cheers } from '../shared/cheers.mjs'
import { liveDrawingLimits } from '../shared/drawingLimits.mjs'
import { activeFlipId, nextFlipCard, offerFlipSteal, startFlipRelay, sharedPlayers, flipPlayer, correctFlip, thankClueGiver } from './flip.mjs'
import { factsEach, paceOptions, reviewSeconds, secondsFor, turnOptions, usualTurns } from '../shared/timing.mjs'
import { browseDeck, chooseCategory, cleanHistory, deal, deckKey, randomInt, selectedTopics, shuffle, validDrawIds, validQuizIds, validTopics, validWordIds } from './deal.mjs'
import { answerHost, finishHandoff, handoffView, hostDeck, inviteHost, isDisplay } from './handoff.mjs'
import { isFamilyTopic, roomAllows } from '../shared/family.mjs'
import { setWordHints, wordHintView } from './replayHints.mjs'
import { challengeQuestion, decideReview, prepareReview, questionPending, reviewView } from './questionReview.mjs'
import { nightView, editQueue, nextGame, nominate, skipTonight, recordGame, clearNominations } from './night.mjs'
import { guideClues, refereeFor, refreshClueGuide } from './classics.mjs'
import { noteSoloRound } from './solo.mjs'
import { rulesFor } from './registry.mjs'
import { tableMove, tableSettled } from './table.mjs'
import { mosaicColumns, mosaicMove } from './mosaic.mjs'
import { lensColumns, uncover } from './lens.mjs'
import { archiveSpotted, spottedJoin, spottedMove } from './spotted.mjs'
import { songMove } from './setlist.mjs'
import { finishChapter, storyMove } from './plot.mjs'
import { buzzerMove, removeBuzz } from './buzzer.mjs'
import { shouldRetry } from './market.mjs'
import { taleLie } from './tales.mjs'
import { billMove, emptyCrew } from './bill.mjs'
import { clearMedia, withdrawMedia } from './media.mjs'
import { setCameo } from './dub.mjs'
import { setPlaylist } from './intro.mjs'
import { aimBeacon } from './beacon.mjs'
import { retireBagRequests, tagBag } from './bags.mjs'
import { crossMove, customGrid, refreshCrossRoles } from './cross.mjs'
import { beginQuiz, configureCustom, customView, quizSpent, resumeQuizPack, takeCustom } from './custom.mjs'
import { addFriendCard, dealFriendCard, dropAuthor, friendView, removeFriendCards } from './friends.mjs'
import { changeTeams, seatTeams, teamsPlaying, teamsView } from './teams.mjs'
import { assignClub, editTournament } from './tournament.mjs'
import { finishTiebreak, keepTie, startTiebreak, submitTiebreak, tiebreakPending } from './tiebreak.mjs'
import { handoffTarget, replaceHolder } from './potato.mjs'
import { sold } from './live-auction.mjs'
import { finishGuestCards, forgetGuestCards, guestView, setGuestMode, submitGuestCards, takeGuestPrompt, validateGuestMode } from './guestCards.mjs'
import { chooseSketch, sketchDeal, suggestTechnique } from './sketch.mjs'
import { openClue } from './identity.mjs'
import { reviewMatches } from './social-rounds.mjs'
import { friendGames, questionKey, socialKey } from '../shared/custom.mjs'
import { submitSketch } from './frame.mjs'
import { contribute, relayView, selectPrint, showChain } from './relay.mjs'
import { check, cleanText, finishScoring, InvalidAction, submit, turnView } from './rules.mjs'
import { eligible, extensionMs, isOpeningStage, openBallot } from './stages.mjs'
import { validBrush, validPoints } from './strokes.mjs'
import { screenSeat, tvAway } from './screens.mjs'
import { guard, report } from './contain.mjs'
import { noteFeat, noteRound } from './recap.mjs'
import { bankPot } from './vault.mjs'
import { handHosting, hostAway, hostOffline } from './hosting.mjs'
import { answerClaim, pendingClaims } from './rejoin.mjs'
import { spectatorView } from './spectators.mjs'
import { acknowledge, canStart, checking, essentialPlayer, newFlow, nextTurnIndex, pacingView, readyDelay, startCheck } from './pacing.mjs'
import { postcards, forgetPostcards, makePostcard } from './postcards.mjs'
import { toggleErrands, changeErrand, errandView } from './errands.mjs'
export { check, InvalidAction } from './rules.mjs'

const letters = 'BCDFGHJKMNPQRSTVWXYZ'
export const randomHex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), byte => byte.toString(16).padStart(2, '0')).join('')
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
export const openRoster = room => room.phase === 'lobby' || (room.phase === 'play' && !!rulesFor(room).untimed)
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

// A new category or round length doesn't change how anyone plays. A
// second ballot or a new scoring rule does, even on a familiar board.
function rulesKey(room) {
  const { game } = room
  const options = room.settings?.[game] ?? {}
  let key = game
  if (game === 'imposter') {
    if (options.closeWords) key += '/close'
    else if (options.duo && room.players.filter(ready).length >= 6) key += '/two'
    if (options.lastChance === false) key += '/noGuess'
  }
  if (game === 'draw' && options.chooseWord === false) key += '/instant'
  if (game === 'dilemma' && options.debate) key += '/debate'
  if (game === 'punchline' && options.playoffs) key += '/playoffs'
  if (room.accuracyOnly && hasSpeedBonus(game)) key += '/accuracy'
  return key
}

function markRulesSeen(room, players) {
  const key = rulesKey(room)
  for (const p of players) if (!p.taught?.includes(key)) (p.taught ??= []).push(key)
}
export const privateAction = type => type === 'selectPrint' || type === 'freshQuiz' || type === 'freshDraw' || type === 'freshWords' || type === 'openClue' || type === 'dealErrand'
const controls = new Set(['queue','nextGame','game','configure','start','lobby','vote','extend','next','reveal','showChain','pause','unpause','begin','autoNext','hold','wrapUp','checkReady','cancelReady','overrideReady','holdAdvance','reviewMatches','tournament','decideTie','reviewQuestion'])
const toggles = { duo:'imposter', lastChance:'imposter', chooseWord:'draw', debate:'dilemma', playoffs:'punchline', teamRelay:'flip' }
const canPause = room => !rulesFor(room).untimed && !rulesFor(room).unpausable && (room.game !== 'flip' || !room.card?.stage)

function crewShortage(room) {
  // A new deal needs a full set of roles. A brief disconnect can be
  // recovered on the result screen without forcing the game to end.
  if (!rulesFor(room).crew || room.phase !== 'reveal' || room.round >= plannedRounds(room)) return
  if (tooFewPlayers(room)) return 'left'
  if (tooFewOnline(room)) return 'offline'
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
  if (room.game === 'potato') {
    parts.push(room.card?.turn)
    // Never turn “Pass to…” into an early end or a different handoff
    // if another phone leaves or rejoins as the host taps.
    if (room.missingPlayer) parts.push(handoffTarget(room) ?? 'end')
  }
  if (room.game === 'story') parts.push(room.card?.step)
  // If a player leaves or rejoins as the host taps Next, never turn an
  // instruction to advance into an instruction to finish, or vice versa.
  if (crewShortage(room)) parts.push('finish')
  // Both edges of a break invalidate pending actions, even if they happen
  // in the same millisecond or a phone misses the paused view altogether.
  if (room.clockRevision) parts.push(room.clockRevision)
  return parts.join('.')
}

// A distant guest can scan from the couch. A large invite must never cover
// a timed turn, a ready check, highlights or a private handoff. It belongs
// just to the paired screen and the break in which the host requested it.
function canShowInvite(room) {
  return !!room.tv?.socket && online(room.host) && !room.locked && !room.sharedPhone &&
    !checking(room) && !room.highlights && room.tiebreak?.stage !== 'answer' &&
    (room.phase === 'lobby' || room.phase === 'reveal' || room.phase === 'final' || room.pausedAt != null) &&
    reservedSeats(room).length < 12
}

function total(room) {
  if (room.phase === 'final') return room.round
  if (crewShortage(room) || (room.phase === 'play' && rulesFor(room).crew && tooFewPlayers(room))) return room.round
  if (room.game === 'bill' && emptyCrew(room)) return room.round
  return plannedRounds(room)
}

// How many turns each player takes. It is settled when the game starts.
function turnsEach(room) {
  if (room.phase !== 'lobby' && room.order) return room.turns ?? 1
  const count = Math.max(games[room.game].min, room.players.filter(ready).length)
  const turns = room.settings?.[room.game]?.turns ?? usualTurns(count)
  // A story longer than twelve pictures no longer fits on its poster.
  return room.game === 'plot' ? Math.max(1, Math.min(turns, Math.floor(12 / count))) : turns
}

function plannedRounds(room) {
  const { rounds } = rulesFor(room)
  if (rounds) return rounds(room, Math.max(games[room.game].min, room.players.filter(ready).length))
  if (room.phase === 'lobby' && (rulesFor(room).rotates || room.game === 'whosaid')) {
    const count = Math.max(games[room.game].min, room.players.filter(ready).length)
    const seats = room.game === 'flip' && room.settings?.flip?.teamRelay && count >= 4 ? count + count % 2 : count
    return seats * (rulesFor(room).rotates ? turnsEach(room) : factsEach(count))
  }
  if (rulesFor(room).rotates) return room.order.length
  if (room.game === 'whosaid') return room.facts ? Math.max(1, room.facts.length) : Math.max(games.whosaid.min, room.players.length) * (room.card?.factsEach ?? 1)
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
/** @returns {Record<string, any>} */
export function roomState(room, seat) {
  const { code, game, phase, round, endAt } = room
  if (isDisplay(seat)) return {...roomState(room, screenSeat), display:true, watchOnly:true}
  // Only public rule switches belong in a waiting player's instructions.
  // Never forward the host's settings, private packs or the current card.
  const variants = {
    accuracyOnly: !!room.accuracyOnly,
    ...(game === 'imposter' ? {
      closeWords: !!room.settings?.imposter?.closeWords, duo: !!room.settings?.imposter?.duo,
      lastChance: room.settings?.imposter?.lastChance !== false,
    } : {}),
    ...(game === 'draw' ? { chooseWord: room.settings?.draw?.chooseWord !== false } : {}),
    ...(game === 'dilemma' ? { debate: !!room.settings?.dilemma?.debate } : {}),
    ...(game === 'punchline' ? { playoffs: !!room.settings?.punchline?.playoffs } : {}),
    ...(game === 'flip' ? { teamRelay: phase === 'lobby' ? !!room.settings?.flip?.teamRelay : !!room.flipTeams } : {}),
  }
  const teams = teamsPlaying(room)
  if (isWaiting(room, seat)) {
    const { id, name, avatar } = seat
    const live = spectatorView(room, total(room), teams)
    const resting = seat.resting && !(seat.missedStart && online(seat))
    live.variants = variants
    return { code, game, me: id, waiting: true, guest: { id, name, avatar }, serverNow: Date.now(),
      phase: 'waiting', live, ...(resting ? { resting: true } : joinsNextRound(room) ? { nextRound: true } : {}) }
  }
  const reveal = phase === 'reveal' || phase === 'final'
  const player = playingSeat(room, seat)
  // Relay assigns a private prompt to every non-host during play. Use its
  // shared view then, and only the revealed steps of the gallery afterward.
  const viewer = seat === screenSeat && (game === 'lens' || (game === 'relay' && phase === 'play'))
    ? room.host : player
  /** @type {Record<string, any>} */
  const base = {
    code, game, phase, round, total: total(room), endAt, extensions: room.extensions ?? 0, serverNow: Date.now(),
    ...(room.unpicked ? { unpicked: true } : {}),
    ...(room.family ? { family: true } : {}),
    ...(room.locked ? { locked: true } : {}),
    ...pacingView(room),
    pace: room.settings?.[game]?.pace ?? 1, topics: selectedTopics(room),
    ...variants,
    ...(room.autoNext ? { autoNext: true } : {}),
    widen: !room.activeCategory && room.settings?.[game]?.widen === true,
    randomCategory: !!room.settings?.[game]?.randomCategory,
    ...(deckKey(game) === 'quiz' ? {difficulty:selectedDifficulty(room)} : {}),
    remote: room.remote, position: position(room), me: player.id, gameInstance: room.gameInstance ?? code,
    ...(game === 'relay' ? relayView(room, viewer) : turnView(room, viewer, reveal)),
    players: room.players.map(p => ({
      id: p.id, name: p.name, avatar: p.avatar, connected: online(p), left: p.token === null,
      ...(phase === 'lobby' && !p.resting && online(p) && p.waveUntil > Date.now() ? {waveUntil:p.waveUntil} : {}),
      ...(p.resting ? { resting: true } : {}),
      ...(teams && p.team !== undefined ? { team: p.team } : {}),
      // Finalist authors sit out the playoff. Giving other phones a list
      // of eligible or waiting voters would identify the two writers.
      eligible: !p.resting && (phase !== 'play' || room.card?.stage === 'playoff' || eligible(room,p)),
      answered: phase === 'intro' ? p.readRules === room.gameInstance : p.answer !== undefined && (reveal || !['steal', 'playoff'].includes(room.card?.stage)),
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
    if (seat === room.host && !room.playlist.sealed && phase === 'lobby') base.playlist.titles = room.playlist.titles
    base.topics = []
    base.randomCategory = false
  }
  Object.assign(base, friendView(room, player), teamsView(room))
  if (room.host.playerId) base.phoneMode = true
  if (seat !== room.host && hostOffline(room)) base.hostOffline = true
  if (seat !== room.host && seat !== screenSeat && hostAway(room)) base.hostAway = room.host.playerId || room.tv ? 'phone' : 'screen'
  if (rulesFor(room).rotates) base.turns = turnsEach(room)
  if (phase === 'lobby' && base.turns && room.settings?.[game]?.turns) base.setTurns = room.settings[game].turns
  // Give the next performer a moment to prepare. Flip It and Plot Twist
  // announce their own turns, and a shared phone passes from hand to hand.
  if (rulesFor(room).rotates && !['flip', 'plot'].includes(game) && (phase === 'play' || phase === 'reveal')) {
    const nextId = room.order[takesTurns(room) ? nextTurnIndex(room) : round]
    const next = room.players.find(p => p.id === nextId && p.token !== null)
    if (next) base.nextUp = next.id
  }
  if (room.sharedPhone) base.sharedPhone = true
  if (game === 'flip' && room.customPacks?.flip?.mode === 'only') base.topics = []
  if (seat === room.host && room.tv) {
    base.tvConnected = true
    if (tvAway(room.tv)) base.tvAway = true
    base.music = !!room.music
  }
  if (seat === screenSeat && room.music !== undefined) base.music = room.music
  const invitation = handoffView(room, seat)
  if (invitation) base.hostOffer = invitation
  if ((seat === screenSeat || seat === room.host) && room.tvDistance) base.tvDistance = true
  if ((seat === screenSeat || seat === room.host) && canShowInvite(room)) {
    if (room.tv.inviteAt === base.position) base.tvInvite = 'showing'
    else if (seat === room.host) base.tvInvite = 'available'
  }
  if (seat === screenSeat || seat === room.host || seat.id === room.remote) {
    base.waitingCount = room.waiting?.length ?? 0
    if (joinsNextRound(room) || (phase === 'lobby' && rulesFor(room).lateJoin && !room.sharedPhone)) {
      base.lateJoin = true
      // Resting or disconnected seats count for capacity, but won't be
      // brought into play automatically at the next change of round.
      if (base.waitingCount) base.joiningCount = room.waiting.filter(joinsOnAdvance).length
    }
  }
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
    if (endAt) base.clock = room.clock
    if (room.pausedAt != null) {
      base.pausedMs = endAt - room.pausedAt
      base.endAt = 0
    }
  }
  // Personal nominations follow the player. A private pack belongs to
  // the same controller across switches between hosting and playing.
  if (phase === 'lobby' || phase === 'final') Object.assign(base, nightView(room, player), customView(room, seat))
  else if (game === 'quiz' && seat === room.host && (phase === 'play' || phase === 'reveal') &&
      room.customPacks?.quiz?.progressId && room.customPacks.quiz.owner === seat.id) {
    Object.assign(base, customView(room, seat))
  }
  if (phase === 'final' && room.players.length === 1 && room.soloRounds) base.soloRounds = room.soloRounds
  if ((seat === screenSeat || seat === room.host) && room.highlights?.position === base.position && base.night) {
    const pages = highlightPages(base.night, base.players.filter(p => !p.left).length)
    if (pages.length) base.highlight = pages.includes(room.highlights.page) ? room.highlights.page : pages[0]
  }
  if (seat === room.host && room.savable && !room.group && !room.sharedPhone && (phase === 'final' || room.night)) {
    base.canSaveGroup = true
  }
  if (seat === room.host || seat.id === room.remote) {
    if (canWrapUp(room) && !questionPending(room)) base.canWrapUp = true
    const returning = pendingClaims(room)
    if (returning.length) base.returning = returning
    if (phase === 'lobby' || (phase === 'final' && deckKey(game) === 'quiz')) base.deck = browseDeck(room)
  }
  // History indexes may reveal private trays, ideas or missing objects.
  const { secret, dealsAhead } = rulesFor(room)
  const hideHistory = room.tiebreak?.stage === 'answer' || (phase === 'play' || (phase === 'reveal' && dealsAhead)) && secret?.(room)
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
export function socketState(room, seat) {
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

export function publish(room) {
  refreshPresence(room)
  if (room.highlights && room.highlights.position !== position(room)) delete room.highlights
  if (room.tv?.inviteAt && (!canShowInvite(room) || room.tv.inviteAt !== position(room))) delete room.tv.inviteAt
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

export function cancelAnswerGrace(player) {
  if (!player.answerGrace) return
  clearTimeout(player.answerGrace)
  delete player.answerGrace
}

// Leave an extension on the same clock, but drop pending reconnects
// whenever play stops, pauses or moves to a different stage.
export function stopClock(room) {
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
  delete room.sketchTips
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
    const timer = room.timer = setTimeout(() => guard('deadline', room, () => {
      if (timer !== room.timer) return
      const strokes = room.strokes
      advanceClock(room, endAt)
      publish(room)
      if (room.game === 'draw' && room.strokes !== strokes) broadcastCanvas(room)
    }), Math.max(0, endAt - Date.now())).unref()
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
  if (room.game === 'imposter' && refreshClueGuide(room)) return true
  if (room.missingPlayer) {
    const missing = room.players.find(p => p.id === room.missingPlayer)
    const covered = room.game === 'picture' && essentialPlayer(room) !== room.missingPlayer
    if (!covered && missing && missing.token !== null && !online(missing)) return false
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
  const { game, card, settings } = room
  if (room.performance?.stealer) return secondsFor('flip', settings?.flip?.pace, 'steal') * 1000
  const turns = rulesFor(room).rotates ? Math.ceil(total(room) / turnsEach(room)) : total(room)
  return secondsFor(game, settings?.[game]?.pace, card.stage, card.factsEach ?? card.entries?.length, turns) * 1000
}

// Remember the full length for the countdown bar. Someone leaving can
// change what the next turn gets, but not the one already running.
function startClock(room, from = Date.now()) {
  const length = duration(room)
  room.clock = length / 1000
  setDeadline(room, from + length)
}

// Whether somebody arriving now gets to play before this game ends.
const joinsNextRound = room => !!rulesFor(room).lateJoin && !room.sharedPhone &&
  (room.phase === 'intro' || ((room.phase === 'play' || room.phase === 'reveal') && room.round < total(room)))
const joinsOnAdvance = p => (!p.resting || p.missedStart) && p.token !== null && online(p)

// Give anyone who arrived during the last round a place in this one. In
// games with turns, theirs comes after everyone else's.
function seatLatecomers(room) {
  if (!rulesFor(room).lateJoin || !room.waiting?.length) return
  const arrivals = room.waiting.filter(joinsOnAdvance)
  if (!arrivals.length) return
  room.waiting = room.waiting.filter(p => !arrivals.includes(p))
  for (const p of arrivals) {
    if (p.missedStart) comeBack(p)
    clearTimeout(p.grace)
    room.players.push(p)
    if (rulesFor(room).rotates) room.order.push(p.id)
  }
  markRulesSeen(room, arrivals)
}

// Same Picture finds its own guides, and a story picks its next narrator a
// chapter ahead.
const takesTurns = room => !!rulesFor(room).rotates && !room.sharedPhone && !['picture', 'plot'].includes(room.game)

// A turn is no fun if the performer's phone is offline. Let the next person
// who is here go first, and keep the missing player's turn for later.
function postponeAbsent(room) {
  if (!takesTurns(room)) return
  const { order, round } = room
  const next = nextTurnIndex(room)
  if (next > round) {
    if (room.flipTeams) [order[round], order[next]] = [order[next], order[round]]
    else order.splice(round, 0, ...order.splice(next, 1))
  }
}

// Once only people who left without saying so have turns to come, end the
// game rather than wait through a minute of silence for each of them.
const longGone = 45_000
function endWithoutAbsent(room, now) {
  postponeAbsent(room)
  if (!takesTurns(room)) return
  const gone = id => room.players.some(p => p.id === id && p.token !== null && !online(p) && now - p.seenAt > longGone)
  if (room.order.slice(room.round).every(gone)) room.order.length = room.round
}

function beginRound(room, startAt = Date.now(), replacement = false) {
  if (!replacement) seatLatecomers(room)
  postponeAbsent(room)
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
  const { deal: dealRound, untimed } = rulesFor(room)
  if (room.game === 'quiz' && replacement) room.card = deal(room)
  else if (dealRound) room.card = dealRound(room)
  else if (room.game === 'draw') sketchDeal(room)
  else if (room.game === 'mime') room.card = takeGuestPrompt(room, room.order[room.round - 1]) ?? takeCustom(room) ?? deal(room)
  else room.card = dealFriendCard(room, plannedRounds(room)) ?? takeCustom(room) ?? deal(room)
  if (room.game === 'quiz' || room.game === 'vault') {
    (room.questionsThisGame ??= []).push(questionKey(room.card.question))
  } else if (friendGames.includes(room.game)) {
    (room.questionsThisGame ??= []).push(socialKey(room.game, room.card))
  }
  if (['draw','mime','describe'].includes(room.game)) {
    const performer = room.order[room.round - 1]
    if (room.game === 'draw') room.drawer = performer
    else room.performance = { performer, solved: 0, marks: [] }
    if (room.game === 'describe') room.performance.referee = refereeFor(room)
  }
  if (!untimed) startClock(room, startAt)
}

function startVote(room, now) {
  check(room.phase === 'play' && isOpeningStage(room), 'Voting isn’t available.')
  stopClock(room)
  if (openBallot(room)) startClock(room, now)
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
  if (room.phase === 'reveal') {
    room.endAt = 0
    // Wait for a missing crew instead of ending the game early.
    if (crewShortage(room) !== 'offline') nextRound(room)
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
        startClock(room, room.endAt)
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
  if (room.game === 'draw' && room.card?.stage === 'chooseWord') {
    if (!tooFewPlayers(room) && room.players.some(p => p.id === room.drawer && p.token !== null)) {
      chooseSketch(room)
      startClock(room, now)
      return
    }
    room.card = ''
  }
  // A late cloud poll anchors a new turn or retry at the last deadline.
  if (rulesFor(room).again?.(room, total(room))) {
    startClock(room, now)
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
  endWithoutAbsent(room, now)
  prepareReview(room, total(room))
  const doubled = countsDouble(room.game, room.round, total(room))
  finishScoring(room, doubled)
  noteSoloRound(room, doubled)
  adjustDifficulty(room)
  noteRound(room)
  // Rotate automatically to the next player's untimed ready screen.
  // The host or guesser can hold the recap for a longer review.
  if (room.game === 'flip' && (!room.autoSeconds || room.sharedPhone) && room.round < total(room)) setDeadline(room, now + 12_000)
  // A finished board or story goes straight to the final screen.
  if (rulesFor(room).untimed || rulesFor(room).oneBoard) {
    finishGame(room)
  }
  else timeResults(room, now)
}

// Flip It always rotates by itself, and the group steps through the relay
// gallery at its own speed.
const advances = room => room.phase === 'reveal' && room.game !== 'flip' && room.game !== 'relay'

function timeResults(room, now) {
  if (room.questionReview && !questionPending(room)) delete room.questionReview.resume
  if (room.autoSeconds) queueAdvance(room, now)
  else if (room.autoNext && advances(room) && !questionPending(room)) setDeadline(room, now + reviewSeconds(room.game, room.players.length) * 1000)
}

function nextRound(room) {
  if (room.round < total(room)) return beginRound(room)
  finishGame(room)
}

// Ends a game with the scores so far. Stories, galleries and boards need
// their last step, and a first round has nothing to show yet.
const canWrapUp = room => !rulesFor(room).untimed && !rulesFor(room).oneBoard && !room.sharedPhone &&
  !['relay', 'plot', 'cross', 'callback', 'bill'].includes(room.game) &&
  (room.phase === 'play' && room.round > 1 || room.phase === 'reveal' && room.round < total(room))

function finishGame(room) {
  stopClock(room)
  room.endAt = 0
  // The rules promise that the last pot goes to the bank.
  if (room.vault) bankPot(room.vault)
  recordGame(room)
  clearMedia(room)
  finishGuestCards(room)
  delete room.questionReview
  delete room.challenges
  delete room.replacement
  delete room.flow
  room.phase = 'final'
  queueAdvance(room)
}

function completesOnAnswers(room) {
  return room.phase === 'play' && room.pausedAt == null && !room.performance && !['clues', 'chooseWord'].includes(room.card?.stage) &&
    !rulesFor(room).untimed && !rulesFor(room).ownPace
}

const writingTitles = room => room.game === 'bill' && room.card?.stage === 'write'

// Socket.IO reports a page reload as a disconnect. Keep the missing
// answer pending briefly without claiming the player is still online.
// Cloud rooms already have a heartbeat grace period.
export function waitForAnswer(room, player, droppedAt = Date.now()) {
  if (room.phase === 'intro') return waitForReader(room, player)
  // Choosing a photo can mean a trip to the camera, which puts the page to sleep.
  const grace = room.game === 'photo' && room.card?.stage === 'write' ? 25_000 : 5500
  const remaining = droppedAt + grace - Date.now()
  const trading = room.game === 'table' && room.phase === 'play' && room.pausedAt == null
  if (remaining <= 0 || (!completesOnAnswers(room) && !trading) || writingTitles(room) || room.endAt <= Date.now() ||
    player.answer !== undefined || !eligible(room, player)) return
  const turn = position(room)
  const timer = setTimeout(() => guard('answer grace', room, () => {
    if (player.answerGrace !== timer) return
    delete player.answerGrace
    if (online(player) || position(room) !== turn || room.endAt <= Date.now()) return
    revealIfComplete(room)
    if (position(room) !== turn) publish(room)
  }), remaining).unref()
  player.answerGrace = timer
}

export function revealIfComplete(room) {
  if (room.phase !== 'play') return
  refreshPresence(room)
  if (room.phase !== 'play') return
  // A paused clock must not restore an offer after either phone drops.
  if (room.game === 'bags') retireBagRequests(room)
  if (room.game === 'table') {
    if (tableSettled(room) && room.pausedAt == null) revealRound(room)
    return
  }
  if (room.pausedAt != null) return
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
  if (!completesOnAnswers(room)) return
  if (rulesFor(room).stranded?.(room)) return revealRound(room)
  if (room.game === 'rank' && room.card.stage === 'revise' && !room.players.some(p => eligible(room, p))) {
    return revealRound(room)
  }
  // A director can reconnect until the writing deadline. An explicit
  // departure removes that obligation and lets a suggestion stand in.
  const waitForDirectors = writingTitles(room)
  const active = room.players.filter(p => (waitForDirectors || online(p) || p.answerGrace) && eligible(room, p))
  if ((!active.length && !waitForDirectors) || active.some(p => p.answer === undefined)) return
  if (room.game === 'market' && shouldRetry(room)) {
    startClock(room)
    return
  }
  if (isOpeningStage(room)) startVote(room, Date.now())
  else revealRound(room)
}

export function broadcastCanvas(room) {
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
    if (!validPoints(points, liveDrawingLimits.batch)) return
    if (room.pointCount + points.length > liveDrawingLimits.points) return
    if (op === 'start') {
      const { color, size } = stroke
      if (room.strokes.length >= liveDrawingLimits.strokes || !validBrush(stroke)) return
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

/**
 * Pass a quick reaction to the shared screen while people look at a result.
 * It never changes the room, so a lost one doesn't matter.
 */
export function cheer(room, seat, kind) {
  const player = playingSeat(room, seat)
  if (!['reveal', 'final'].includes(room.phase) || room.pausedAt != null || !cheers.includes(kind)) return
  if (!room.players.includes(player) || Date.now() - (player.cheeredAt ?? 0) < cheerGap) return
  player.cheeredAt = Date.now()
  noteFeat(player, 'fan')
  const event = { kind, id: player.id }
  // Without a shared screen, everyone watches on their own phone. Skip a
  // device that is behind, so reactions can't fill up its connection.
  for (const other of room.host.playerId ? participants(room) : [room.host]) {
    if (other !== seat) other.socket?.volatile.emit('cheer', event)
  }
  room.tv?.socket?.volatile.emit('cheer', event)
  return true
}

export function unbind(seat, reason) {
  clearTimeout(seat.grace)
  if (seat.socket) {
    seat.socket.data.session = null
    if (reason) seat.socket.emit('closed', reason)
    seat.socket = null
  }
}

// The holiday shelf and the holiday mix pick games together with their cards.
function dealFrom(room, topics, game = room.game) {
  if (topics === undefined || room.customPacks?.[game]) return
  check(validTopics(game, topics) && (!room.family || topics.every(name => isFamilyTopic(game, name))), 'Select available topics.')
  room.settings = { ...room.settings, [game]: { ...room.settings?.[game], topics: [...new Set(topics)], randomCategory: false } }
}

export function createRoom(game, history, options) {
  check(options === undefined || (options && typeof options === 'object'), 'Select available topics.')
  const action = Array.isArray(options) ? {topics:options} : options ?? {}
  if (action.unpicked === true) game = 'quiz'
  checkGame(game)
  const code = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')
  const host = { id: 'host', token: randomHex(24) }
  const room = { code, game, host, players: [], waiting: [], phase: 'lobby', round: 0, history: cleanHistory(history), lengths: {} }
  resetTurn(room)
  if (action.options?.family === true) room.family = true
  if (action.unpicked === true) room.unpicked = true
  else selectGame(room, game, action.options ?? {topics:action.topics}, host)
  // A prepared pack is sent only when its creator confirms a new lobby.
  // Rebuild the cards with the same validation and ownership as Settings.
  const custom = action.options?.custom
  if (custom !== undefined) {
    check(!room.unpicked && custom && (custom.mode === 'only' || custom.mode === 'mix'), 'Choose a game and a pack.')
    configureCustom(room, custom, host)
    if (custom.progress !== undefined) resumeQuizPack(room, custom.progress)
  }
  if (action.options?.playHere === true) {
    hostAction(room, { type: 'playHere', name: cleanText(action.name, 16) || 'Host',
      avatar: action.avatar ?? 0, autoAvatar: action.autoAvatar === true }, host)
  }
  return room
}

function selectGame(room, game, options, seat) {
  checkGame(game)
  check(roomAllows(room, game), 'Choose a game in Family mode.')
  const { topics, randomCategory, difficulty, rounds, pace, lineup } = options ?? {}
  // Validate a preset and its queue before changing the current game.
  const candidate = { ...room, game, unpicked: false }
  if ([topics, randomCategory, difficulty, rounds, pace].some(value => value !== undefined)) {
    hostAction(candidate, {type:'configure', topics, randomCategory, difficulty, rounds, pace}, seat)
  }
  if (lineup !== undefined) editQueue(candidate, {type:'queue', games:lineup})
  if (candidate.settings) room.settings = candidate.settings
  if (candidate.lengths) room.lengths = candidate.lengths
  if (lineup !== undefined) room.queue = candidate.queue
  if (room.game !== game) delete room.guestDeck
  room.game = game
  delete room.unpicked
}

const reservedSeats = room => [...room.players, ...(room.waiting ?? [])].filter(p => p.token !== null)

// Before a guest joins, share only when they can take a seat. Never expose
// the roster, game settings or the contents of a round on an invite link.
export function inviteStatus(room) {
  if (room.sharedPhone) return 'sharing'
  if (room.locked) return 'locked'
  if (reservedSeats(room).length >= 12) return 'full'
  if (openRoster(room)) return room.phase === 'lobby' ? 'lobby' : 'live'
  return joinsNextRound(room) ? 'nextRound' : 'nextGame'
}

export function joinPlayer(room, action) {
  check(!room.sharedPhone, 'This game is sharing one phone. Join when the lobby reopens.')
  const reserved = reservedSeats(room)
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
  check(reserved.length < 12, 'This room is full. Up to 12 people can play, so team up with a friend and share a phone.')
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
  seatTeams(room)
  return seat
}

export function removePlayer(room, seat) {
  if (isDisplay(seat)) {
    room.displays = room.displays.filter(viewer => viewer !== seat)
    clearTimeout(seat.grace)
    return
  }
  forgetGuestCards(room, seat)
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
export function scheduleRemoval(room, seat) {
  if (!Object.hasOwn(room.host, 'socket') || seat.id === room.host.playerId) return
  clearTimeout(seat.grace)
  seat.grace = setTimeout(() => guard('seat grace', room, () => {
    if (online(seat) || (!openRoster(room) && !isWaiting(room, seat) && !isDisplay(seat))) return
    removePlayer(room, seat)
    publish(room)
  }), Math.max(0, seatDeadline(room, seat) - Date.now())).unref()
}

// Back after missing the start: a seat from the next round, not a rest.
export function comeBack(player) {
  delete player.missedStart
  delete player.resting
}

function returnFromRest(player, now) {
  delete player.missedStart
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
    if (starting && !online(p) && !rulesFor(room).untimed) {
      // Not their choice, so they can still drop in once they're back.
      if (!p.resting && rulesFor(room).lateJoin && !room.sharedPhone) p.missedStart = true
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

// Some deals need their full crew at the table, not just in the room.
function tooFewOnline(room) {
  return !!rulesFor(room).crew && room.players.filter(p => p.token !== null && ready(p)).length < games[room.game].min
}

function checkPerformer(room) {
  if (!rulesFor(room).rotates || room.phase !== 'play' || room.pausedAt != null) return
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
  else if (rulesFor(room).rotates) {
    if (tooFewPlayers(room)) room.order.length = room.round
    else room.order = room.order.filter((id, i) => i < room.round || id !== seat.id)
    checkPerformer(room)
  }
  // The rest of the group may have been waiting for this person to read the rules.
  beginOnceRead(room)
}

// So does a pack with no questions left. A song list needs checking first, and a new crew may want to pick teams.
const canRunOn = room => !room.sharedPhone && !room.teams && room.game !== 'setlist' && !rulesFor(room).untimed && !(room.game === 'quiz' && quizSpent(room)) &&
  [...room.players, ...(room.waiting ?? [])].filter(p => p.token !== null && online(p)).length >= games[room.game].min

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
      if (room.autoNext && room.phase === 'reveal') setDeadline(room, 0)
      room.autoNext = false
      room.autoSeconds = action.seconds
      queueAdvance(room)
      break
    case 'reviewQuestion': {
      // A timer paused for this review can resume. A timer the host
      // already held for discussion should remain on hold.
      const resume = room.endAt > 0 || room.questionReview?.resume || action.resume === true
      decideReview(room, action.decision)
      if (action.decision === 'replace') beginRound(room, Date.now(), true)
      else if (resume) timeResults(room, Date.now())
      break
    }
    case 'reviewMatches':
      reviewMatches(room, action)
      if ((room.flow || room.autoNext) && room.endAt) {
        if (room.flow) room.flow.held = true
        setDeadline(room, 0)
      }
      break
    case 'holdAdvance':
      check(room.flow && !checking(room) && typeof action.held === 'boolean', 'There’s no automatic advance.')
      if (room.questionReview && !questionPending(room)) delete room.questionReview.resume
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
    case 'tvInvite':
      check(seat === room.host && canShowInvite(room), 'Show the room code in the lobby or during a break.')
      check(typeof action.enabled === 'boolean', 'Choose whether to enlarge the room code.')
      if (action.enabled) room.tv.inviteAt = position(room)
      else delete room.tv.inviteAt
      break
    case 'highlight': {
      check(seat === room.host, 'Only the host can present highlights.')
      if (action.page === null) {
        delete room.highlights
        break
      }
      check(room.phase === 'lobby' || room.phase === 'final', 'Show highlights between games.')
      check(!room.tiebreak || room.tiebreak.stage === 'done', 'Settle the tie before presenting.')
      const { night } = nightView(room, screenSeat)
      const pages = highlightPages(night, room.players.filter(p => p.token !== null).length)
      check(pages.includes(action.page), 'These results have changed. Choose another page.')
      // Never let a queued game start behind a presentation. The host can
      // resume the queue explicitly after closing the last slide.
      if (room.flow?.kind === 'queue' && !room.flow.held) {
        room.flow.held = true
        setDeadline(room, 0)
      }
      room.highlights = { position:position(room), page:action.page }
      break
    }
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
    case 'queue': {
      const added = Array.isArray(action.games) ? action.games.filter(game => !room.queue?.includes(game)) : []
      const candidate = {...room}
      editQueue(candidate, action)
      for (const game of added) dealFrom(candidate, action.topics, game)
      room.queue = candidate.queue
      room.settings = candidate.settings
      if (room.phase === 'final') queueAdvance(room)
      return
    }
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
      return selectGame(room, action.game, action.options ?? {topics:action.topics}, seat)
    }
    case 'configure': {
      check(room.phase === 'lobby', 'Return to the lobby to change game settings.')
      validateGuestMode(room, action)
      const { game } = room
      const { rounds, turns, pace, topics, accuracyOnly, widen, columns, randomCategory, difficulty } = action
      if (difficulty !== undefined) {
        check(deckKey(game) === 'quiz' && (difficulty === 'mixed' || difficulty === 'adaptive' || difficulties.includes(difficulty)),
          'Choose Easy, Medium, Hard or Mixed.')
      }
      if (randomCategory !== undefined) {
        check(rulesFor(room).surprise && typeof randomCategory === 'boolean' &&
          (!randomCategory || !topics?.length), 'Choose either random or specific categories.')
      }
      if (columns !== undefined) {
        check(rulesFor(room).columns?.includes(columns), 'Choose a puzzle size.')
      }
      if (widen !== undefined) check(typeof widen === 'boolean', 'Choose a question preference.')
      if (accuracyOnly !== undefined) check(typeof accuracyOnly === 'boolean', 'Choose a scoring mode.')
      if (rounds !== undefined) check(games[game].lengths.includes(rounds), 'Choose one of the available lengths.')
      if (turns !== undefined) check(rulesFor(room).rotates && turnOptions.includes(turns), 'Choose how many turns each player gets.')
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
      if (turns !== undefined) settings.turns = turns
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
      check(player && player.token !== null && !room.sharedPhone, 'That player isn’t in the room.')
      check(player.id !== room.host.playerId, 'Switch to screen only to stop playing.')
      cancelAnswerGrace(player)
      unbind(player, 'The host removed you from the room.')
      delete player.connected
      if (room.phase === 'lobby') removePlayer(room, player)
      else leavePlayer(room, player)
      dropAuthor(room, player.id)
      revealIfComplete(room)
      break
    }
    case 'nextGame':
    case 'lobby':
    case 'start': {
      if (action.type === 'nextGame') {
        room.game = nextGame(room, action.game)
        delete room.unpicked
        clearNominations(room)
        // With everyone here, the queue goes straight on to the next rules.
        // The lobby is one tap away from there.
        if (action.begin === true && canRunOn(room)) {
          prepareRoster(room, false)
          return hostAction(room, { type: 'start', intro: true }, seat)
        }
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
      room.frame = undefined
      room.echo = undefined
      room.usedTargets = undefined
      delete room.soloRounds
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
        if (rulesFor(room).rotates) {
          const ids = room.players.map(p => p.id)
          const lap = room.sharedPhone ? ids : shuffle(ids)
          room.turns = turnsEach(room)
          const relay = room.game === 'flip' ? startFlipRelay(room, lap) : undefined
          room.order = relay ?? Array.from({ length: room.turns }, () => lap).flat()
        }
        // Untimed games and Flip It already wait for the players.
        const introduction = rulesKey(room)
        if (action.intro === true && !rulesFor(room).untimed && room.game !== 'flip' &&
            room.players.some(p => !p.taught?.includes(introduction))) {
          resetTurn(room)
          room.phase = 'intro'
        }
        else beginRound(room)
      }
      break
    }
    case 'begin':
      check(room.phase === 'intro', 'This game has already started.')
      beginFirstRound(room)
      break
    case 'extend':
      check(room.phase === 'play' && room.endAt > Date.now(), 'There’s no active timer.')
      check(!room.performance?.stealer, 'Steals have a fixed timer.')
      check(room.game !== 'flip' || !room.card.stage, 'Wait for the first word.')
      check((room.extensions ?? 0) < 4, 'You’ve already added two minutes to this timer.')
      room.extensions = (room.extensions ?? 0) + 1
      setDeadline(room, room.endAt + extensionMs)
      break
    case 'vote':
      // A skip gives unfinished drafts a moment to arrive. Pressing again goes at once.
      if (action.soon === true && room.phase === 'play' && room.pausedAt == null && isOpeningStage(room) && room.endAt - Date.now() > lastCallMs + 1000) {
        setDeadline(room, Date.now() + lastCallMs)
        break
      }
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
      nextRound(room)
      break
    case 'wrapUp':
      check(canWrapUp(room), 'This game can’t be finished early.')
      check(!questionPending(room), 'Review the challenged answer first.')
      // An unfinished round has no scores yet, so it doesn't count.
      if (room.phase === 'play') {
        resetTurn(room)
        room.round--
      }
      finishGame(room)
      break
    case 'autoNext':
      check(typeof action.on === 'boolean', 'Choose whether rounds start by themselves.')
      room.autoSeconds = 0
      if (!checking(room)) clearFlow(room)
      room.autoNext = action.on
      if (!advances(room)) break
      stopClock(room)
      room.endAt = 0
      timeResults(room, Date.now())
      break
    case 'hold':
      check(advances(room) && room.endAt > 0, 'The results aren’t on a timer.')
      if (room.questionReview) room.questionReview.resume = action.review === true
      if (room.flow) room.flow.held = true
      stopClock(room)
      room.endAt = 0
      break
    default:
      throw new InvalidAction('Unknown action.')
  }
}

const performancePoints = 250

function perform(room, seat, { type, round, turnIndex, solved, guesser }) {
  const turn = room.performance
  check(room.phase === 'play' && room.round === round && room.endAt > Date.now(), 'This turn has ended.')
  const player = room.game === 'flip' ? flipPlayer(room, seat) : seat
  const foul = type === 'foul'
  const referee = turn?.referee
  if (foul) check(turn && seat.id === referee, 'Only the referee can call a slip.')
  else check(turn && player && (turn.stealer ?? turn.performer) === player.id, 'Only the current performer can mark a card.')
  check(room.game !== 'flip' || !room.card.stage, 'Wait for the first word.')
  check(turnIndex === turn.marks.length + (turn.stealer ? 2 : 1), 'That card has already been marked.')
  if (foul) solved = false
  check(typeof solved === 'boolean', 'Choose solved or pass.')
  if (turn.stealer) {
    turn.stealResult = { word: room.card.word, solved }
    return revealRound(room)
  }
  // The performer names whoever called out the answer, and both of them
  // score. In Flip It the performer is the one guessing.
  const friend = room.game === 'flip' || !solved ? undefined :
    room.players.find(p => p.id === guesser && p !== player && p.token !== null)
  check(room.game === 'flip' || !solved || friend, 'Choose who guessed it.')
  check(!friend || friend.id !== referee, 'The referee can’t score this turn.')
  turn.marks.push({ word: room.card.word, solved, ...(friend ? { guesser: friend.id } : {}),
    ...(foul ? { foul } : referee ? { referee } : {}) })
  if (solved) {
    turn.solved++
    player.gain += room.game === 'flip' ? 1 : performancePoints
    if (friend) friend.gain += performancePoints
  }
  // Deal the next prompt without restarting the shared, extendable timer.
  const next = room.game === 'flip' ? nextFlipCard(room, player.id) : takeGuestPrompt(room, player.id) ?? takeCustom(room) ?? deal(room)
  if (!next) {
    turn.finished = true
    return revealRound(room)
  }
  room.card = next
  if (room.game === 'describe') turn.referee = refereeFor(room)
}

// Change the result on a played card without re-dealing it, losing the
// current prompt or resetting a timer. A referee's slip stays final.
function correctPerformance(room, player, { round, index, revision, guesser }) {
  const turn = room.performance
  const reveal = room.phase === 'reveal'
  check((room.game === 'mime' || room.game === 'describe') && turn && round === room.round &&
    (reveal || (room.phase === 'play' && room.endAt > Date.now())), 'This turn is closed.')
  check(player.id === turn.performer && player.token !== null, 'Only the performer can correct this score.')
  check(Number.isInteger(index) && index >= 0 && index < turn.marks.length &&
    (reveal || index === turn.marks.length - 1), 'Pick the last card or wait for results.')
  const mark = turn.marks[index]
  check(!mark.foul, 'The referee called a slip on this card.')
  check(revision === (mark.revision ?? 0), 'This card has already been corrected.')
  // Referees can change when phones disconnect. Exclude whoever saw
  // this particular word, even if somebody else now has the buzzer.
  const friend = room.players.find(p => p.id === guesser && p !== player && p.id !== mark.referee && p.token !== null)
  check(guesser === null || friend, 'Choose a guesser or mark this card as passed.')
  if (mark.guesser === friend?.id) return
  const previous = room.players.find(p => p.id === mark.guesser)
  function adjust(p, role, delta) {
    if (!p || !delta) return
    p.gain += delta * performancePoints
    // Reveal has already committed the gains and the night's awards.
    if (reveal) {
      p.score += delta * performancePoints
      noteFeat(p, role, delta)
    }
  }
  const change = Number(!!friend) - Number(mark.solved)
  adjust(player, 'performer', change)
  adjust(previous, 'guesser', -1)
  adjust(friend, 'guesser', 1)
  turn.solved += change
  mark.solved = !!friend
  mark.guesser = friend?.id
  mark.revision = revision + 1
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

// Start as soon as everyone here has read the rules.
function beginOnceRead(room) {
  if (room.phase !== 'intro' || tooFewPlayers(room) || tooFewOnline(room)) return
  const here = room.players.filter(p => p.token !== null && ready(p))
  if (here.length && here.every(p => p.readRules === room.gameInstance)) beginFirstRound(room)
}

// Checking a message shouldn't cost anyone the rules, so give a phone that
// drops out a moment to come back before the others start without it.
function waitForReader(room, player) {
  const { gameInstance } = room
  setTimeout(() => guard('reader grace', room, () => {
    if (online(player) || room.gameInstance !== gameInstance) return
    beginOnceRead(room)
    if (room.phase === 'play') publish(room)
  }), 8000).unref()
}

// Long enough for phones to send what's half written.
const lastCallMs = 3500

function beginFirstRound(room) {
  check(!tooFewPlayers(room), 'Too many players have left. Go back to the lobby.')
  check(!tooFewOnline(room), 'Someone’s phone is offline. Wait for them to reconnect.')
  markRulesSeen(room, room.players)
  beginRound(room)
}

function changeHost(room, seat, { type, id, resume }) {
  if (type === 'takeHost') check(hostAway(room), 'The host is back.')
  else check(seat === room.host, 'Only the host can hand over.')
  const heir = type === 'takeHost' ? seat : room.players.find(p => p.id === id)
  if (heir) cancelAnswerGrace(heir)
  const screen = seat === room.host && !seat.playerId ? seat.socket : undefined
  const former = handHosting(room, heir)
  finishHandoff(room, former?.id ?? 'left', heir)
  if (type === 'passHost' && resume === true && room.phase === 'play' && room.pausedAt != null) unpause(room)
  // A shared screen has no seat to go back to.
  if (screen) {
    screen.data.session = null
    screen.emit('closed', heir.name + ' is hosting now. The game carries on without this screen.')
  }
  if (former && !online(former) && openRoster(room)) scheduleRemoval(room, former)
  revealIfComplete(room)
}

export function playAction(room, seat, action) {
  check(!isDisplay(seat), 'This screen is display only.')
  check(!isWaiting(room, seat), 'Wait for the host to open the lobby.')
  // Someone with a new phone may need an answer at any moment, even in a pause.
  if (action.type === 'letBack') {
    check(seat === room.host || seat.id === room.remote, 'Only the host can do that.')
    return answerClaim(room, action)
  }
  // The TV has no controls within reach, so the host's device works its music.
  if (action.type === 'music') {
    check(seat === room.host, 'Only the host can do that.')
    check(typeof action.on === 'boolean', 'Choose whether to play music.')
    room.music = action.on
    return
  }
  if (action.type === 'passHost' || action.type === 'takeHost') return changeHost(room, seat, action)
  // Phone and TV can advance at the same moment. Ignore stale button presses.
  if (action.position != null || action.type === 'cross' || action.type === 'aim' || action.type === 'tagBag' ||
      action.type === 'challengeQuestion' || action.type === 'reviewQuestion' || action.type === 'performFix' || action.type === 'sketchTip' ||
      action.type === 'guideClues' || action.type === 'tvInvite' ||
      (room.replacement && ['answer','next','vote','reveal'].includes(action.type)) ||
      action.type === 'tiebreakAnswer' || action.type === 'decideTie' ||
      (room.game === 'shop' && ['answer', 'reveal', 'next'].includes(action.type)) ||
      (['potato','story'].includes(room.game) && action.type === 'answer') ||
      (room.clockRevision && ['story', 'taleLie', 'title', 'matchPosters'].includes(action.type))) {
    check(action.position === position(room), 'The game has moved on.')
  }
  if (room.pausedAt != null) {
    check(['unpause','lobby','wrapUp','lock','tvDistance','tvInvite','offerHost','answerHost'].includes(action.type), 'The game is paused.')
  }
  const player = playingSeat(room, seat)
  if (checking(room)) {
    check(['ready','cancelReady','overrideReady','tvDistance','lock','autoAdvance','autoNext'].includes(action.type),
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
    if ((room.flow?.kind === 'next' || room.autoNext) && room.endAt) {
      room.questionReview.resume = true
      if (room.flow) room.flow.held = true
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
  if (action.type === 'sketchTip') return suggestTechnique(room, player, action)
  if (action.type === 'guideClues') return guideClues(room, seat, player, action)
  if (action.type === 'chooseWord') {
    check(room.game === 'draw' && room.phase === 'play' && room.card?.stage === 'chooseWord' &&
      room.round === action.round && room.endAt > Date.now(), 'The artist has a word already.')
    check(room.drawer === player.id && player.token !== null, 'Only the artist can choose a word.')
    check(Number.isInteger(action.index), 'Pick one of your words.')
    chooseSketch(room, action.index)
    startClock(room)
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
  if (action.type === 'teams') return changeTeams(room, seat, player, action)
  if (action.type === 'addCard') {
    check(!room.family, 'Family mode uses the included cards.')
    return addFriendCard(room, player, action.text)
  }
  if (action.type === 'dropCards') return removeFriendCards(room, seat, player, action.text)
  if (action.type === 'nominate') return nominate(room, player, action.game)
  if (action.type === 'skipTonight') return skipTonight(room, player, action.game)
  if (action.type === 'perform' || action.type === 'foul') return perform(room, player, action)
  if (action.type === 'performFix') return correctPerformance(room, player, action)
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
  if (action.type === 'flipBest') {
    check(room.game === 'flip' && room.phase === 'reveal' && action.round === room.round, 'This turn is closed.')
    return thankClueGiver(room, player, action)
  }
  if (action.type === 'flipReady') {
    check(room.game === 'flip' && room.phase === 'play' && room.round === action.round &&
      room.card.stage === 'ready' && flipPlayer(room, player), 'Wait for your turn.')
    room.card.stage = 'countdown'
    room.clock = 3
    setDeadline(room, Date.now() + 3000)
    return
  }
  if (action.type === 'gotIt') {
    // The last tap can land just after the host has started the round.
    if (room.phase !== 'intro') return
    player.readRules = room.gameInstance
    beginOnceRead(room)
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
    else startClock(room)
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
  if (action.type === 'sketch') {
    submitSketch(room, player, action)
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

// Closing a stage stops its clock first. Restart it if that didn't finish,
// or a round everybody has answered would never end.
function resumeClock(room) {
  if (room.pausedAt == null && room.endAt > Date.now()) setDeadline(room, room.endAt)
}

// The server is about to restart. Stop a running clock so nobody loses time
// while their screen reconnects. The host resumes it like any other break.
export function holdRoom(room) {
  if (room.phase === 'play' && room.pausedAt == null && room.endAt > Date.now() && canPause(room)) pause(room)
}

// Continue a room that was saved before a restart. Every seat starts out
// disconnected and has the usual time to come back.
export function reopenRoom(room, savedAt) {
  const now = Date.now()
  room.host.socket = null
  for (const seat of new Set([...members(room), ...room.players])) {
    if (seat.token === null) continue
    if (seat !== room.host) seat.connected = false
    if (seat.token) seat.seenAt = now
  }
  // Neither pictures nor voice clips leave memory. Reopen their lobby.
  if (['photo','soundbooth'].includes(room.game) && ['play', 'reveal'].includes(room.phase)) hostAction(room, { type: 'lobby' }, room.host)
  else if (room.endAt && room.pausedAt == null) setDeadline(room, Math.max(room.endAt + now - savedAt, now + 8000))
  for (const seat of members(room)) {
    if (seat !== room.host && seat.token && (openRoster(room) || isWaiting(room, seat) || isDisplay(seat))) scheduleRemoval(room, seat)
  }
}

// An unexpected error can leave a round half finished. Carry on if every
// screen can still show it and its clock is running. Otherwise return the
// group to the lobby, and close the room only if that fails too.
export function recoverRoom(room) {
  const stalled = () => room.phase === 'play' && (!room.card ||
    (room.pausedAt == null && room.endAt > 0 && room.endAt <= Date.now()))
  for (const repair of [() => resumeClock(room), () => hostAction(room, { type: 'lobby' }, room.host)]) {
    try {
      repair()
      if (stalled()) continue
      publish(room)
      return
    } catch (error) {
      report(error, 'recovery', room)
    }
  }
  room.close?.('Something went wrong. Please open a new room.')
}
