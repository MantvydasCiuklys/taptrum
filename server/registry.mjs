import { validPin } from '../shared/mood.mjs'
import { check, InvalidAction } from './validation.mjs'
import { guessWord } from './guessing.mjs'
import * as classic from './classics.mjs'
import { arcadeDeal, arcadeScore, arcadeSubmit, arcadeView } from './arcade.mjs'
import { atlasScore, atlasSubmit, atlasView } from './atlas.mjs'
import { bagsDeal, bagsScore, bagsView } from './bags.mjs'
import { beaconDeal, beaconScore, beaconView } from './beacon.mjs'
import { billDeal, billScore, billView, openBillVote } from './bill.mjs'
import { buzzerDeal, buzzerView } from './buzzer.mjs'
import { callbackDeal, callbackEligible, callbackScore, callbackSubmit, callbackView } from './callback.mjs'
import { circuitDeal, scorePaths, validatePath } from './circuit.mjs'
import { crossDeal, nextCrossTurn } from './cross.mjs'
import { dubDeal } from './dub.mjs'
import { echoAnswer, echoDeal, echoEligible, echoRounds, echoScore, echoStranded, echoView, openClues } from './echo.mjs'
import { scoreFlipRelay } from './flip.mjs'
import { editDeal, editScore, editSubmit, editView, publishEdit } from './edit.mjs'
import { frameAnswer, frameDeal, frameEligible, frameRounds, frameScore, frameView, openGallery, openTitles } from './frame.mjs'
import { introDeal, introScore, introSubmit, introView } from './intro.mjs'
import { lensDeal, lensView } from './lens.mjs'
import { linkDeal, linkView, scoreLinks, shareLinks, submitLink } from './links.mjs'
import { marketDeal, marketScore, marketSubmit, marketView } from './market.mjs'
import { mosaicDeal, mosaicScore } from './mosaic.mjs'
import { nextShift, parcelDeal, parcelScore, parcelSubmit, parcelView } from './parcel.mjs'
import { mediaScore, mediaSubmit, mediaView, openMedia } from './media.mjs'
import { alibiDeal, alibiStranded, alibiView, openAlibi, scoreAlibi, submitAlibi } from './alibi.mjs'
import { brainDeal, brainView, openBrain, scoreBrain, submitBrain } from './brain.mjs'
import { auctionDeal, auctionView, canBid, scoreAuction, submitAuction } from './live-auction.mjs'
import { potatoDeal, potatoView, scorePotato, submitPotato } from './potato.mjs'
import { openReceipt, receiptDeal, receiptView, scoreReceipt, submitReceipt } from './receipt.mjs'
import { canWrite, nextWriter, scoreStory, storyDeal, storyView, submitStoryWord } from './story.mjs'
import { pictureDeal, pictureScore, pictureSubmit, pictureView } from './picture.mjs'
import { plotDeal, plotView } from './plot.mjs'
import { pollDeal, pollScore, pollSubmit, pollView } from './poll.mjs'
import { pressDeal, pressSubmit } from './press.mjs'
import { openRevision, rankDeal, rankEligible, rankScore, rankSubmit, rankView } from './rank.mjs'
import { beginRelayLeg } from './relay.mjs'
import { setlistDeal, setlistView } from './setlist.mjs'
import { shelfDeal, shelfScore, shelfSubmit, shelfView } from './shelf.mjs'
import { nextShopPick, shopDeal, shopScore, shopSubmit, shopView } from './shop.mjs'
import { retrySky, skyDeal, skyScore, skySubmit, skyView } from './sky.mjs'
import { canJudge, startDebate, startPlayoff } from './social-rounds.mjs'
import { spotlightScore, spotlightSubmit, spotlightView } from './spotlight.mjs'
import { spottedDeal, spottedView } from './spotted.mjs'
import { tableDeal, tableScore, tableView } from './table.mjs'
import { openTaleVote, talesDeal, talesScore, talesSubmit, talesView } from './tales.mjs'
import { taxiDeal, taxiScore, taxiSubmit, taxiView } from './taxi.mjs'
import { trainDeal, trainScore, trainSubmit, trainView } from './train.mjs'
import { vaultDeal, vaultScore, vaultSubmit, vaultView } from './vault.mjs'
import { wakeDeal, wakeScore, wakeSubmit, wakeView } from './wake.mjs'

/**
 * How the server runs one game. Everything is optional: leave out what a
 * game doesn't need and the room engine uses its normal behaviour.
 *
 * @typedef {object} Rules
 * @property {(room: any) => any} [deal] Deals the round. Defaults to a card from the game's deck.
 * @property {(room: any, seat: any, reveal: boolean) => object} [view] The complete public card for one seat.
 * @property {boolean} [blank] The view also runs before the first deal.
 * @property {(room: any, seat: any, reveal: boolean) => object} [detail] Fields to add to the shared answer view.
 * @property {(room: any, player: any, value: any, extra: Extra) => void} [submit] Checks an answer. The engine stores it.
 * @property {(room: any, player: any, value: any, extra: Extra) => any} [answer] Checks and stores an answer itself.
 * @property {(room: any, player: any, value: any, extra: Extra) => string} [write] Cleans text sent in the writing stage.
 * @property {(room: any) => any} [ballot] Opens the second stage. Return false to skip straight to the reveal.
 * @property {(room: any) => void} [score] Awards points at the reveal.
 * @property {(room: any, total: number) => any} [again] Continues the same round instead of revealing it.
 * @property {(room: any, player: any) => boolean} [eligible] Whether a player can act in this stage.
 * @property {(room: any) => boolean} [secret] Whether deck history would give away the current round.
 * @property {boolean} [dealsAhead] The first round deals every card, so deck history stays private until the end.
 * @property {(room: any) => boolean} [stranded] Whether the people this round depends on have all left.
 * @property {(room: any, waiting: number) => number} [rounds] Counts the rounds when they depend on the group. In the lobby, waiting is the number of players.
 * @property {boolean} [rotates] Everyone takes one turn in the spotlight.
 * @property {boolean} [lateJoin] Every round stands on its own, so a new player can take part from the next one.
 * @property {boolean} [crew] Every round needs the minimum number of connected players.
 * @property {boolean} [untimed] Has no clock and accepts new players throughout.
 * @property {boolean} [unpausable] Timing or audio makes a break unfair.
 * @property {boolean} [ownPace] Ends on its own moves, not once everybody has answered.
 * @property {boolean} [oneBoard] Skips the round results and goes straight to the final screen.
 * @property {boolean} [surprise] Can pick a random category.
 * @property {number[]} [columns] Puzzle sizes the host can choose.
 *
 * @typedef {{ points: number, replacement?: any, prediction?: any, bank?: any, effect?: any, second?: any }} Extra
 */

const always = () => true
const here = player => player.token !== null
const refuse = message => () => { throw new InvalidAction(message) }
const seated = ({ card }, player) => here(player) && Object.hasOwn(card.seats, player.id)
// With just one submission, its author has no legal choice to make.
const voter = ({ card }, player) => card.entries?.length !== 1 || player.id !== card.entries[0].author

/** @type {Record<import('../src/protocol.ts').Game, Rules>} */
export const registry = {
  frame: {
    secret: always, dealsAhead: true, rounds: frameRounds, deal: frameDeal, view: frameView, answer: frameAnswer, again: openTitles,
    ballot: openGallery, score: frameScore, eligible: frameEligible,
  },
  echo: {
    crew: true, secret: always, rounds: echoRounds, deal: echoDeal, view: echoView, answer: echoAnswer,
    ballot: openClues, score: echoScore, eligible: echoEligible, stranded: echoStranded,
  },
  wake: {
    crew: true, deal: wakeDeal, view: wakeView, answer: wakeSubmit, score: wakeScore,
    eligible: ({ regatta }, player) => here(player) && Object.hasOwn(regatta, player.id),
  },
  callback: {
    crew: true, deal: callbackDeal, view: callbackView, answer: callbackSubmit, score: callbackScore,
    eligible: callbackEligible,
  },
  link: {
    lateJoin: true, crew: true, deal: linkDeal, view: linkView, answer: submitLink, ballot: shareLinks, score: scoreLinks,
    eligible: ({ card }, player) => here(player) && (card.stage === 'write' || !!card.hands[player.id]?.length),
  },
  bid: { lateJoin: true, crew: true, detail: classic.bidView, submit: classic.bidSubmit, score: classic.bidScore },
  beacon: {
    crew: true, ownPace: true, deal: beaconDeal, view: beaconView, score: beaconScore,
    answer: refuse('Choose a mirror and an angle.'),
  },
  bags: {
    crew: true, deal: bagsDeal, view: bagsView, score: bagsScore, eligible: seated,
    answer: refuse('Choose a bag to tag or release.'),
  },
  parcel: {
    crew: true, secret: always, deal: parcelDeal, view: parcelView, submit: parcelSubmit, again: nextShift, score: parcelScore,
    eligible: ({ card }, player) => here(player) && card.crew.includes(player.id),
  },
  bank: {
    lateJoin: true, crew: true, detail: ({ card }) => ({ rink: card }), submit: classic.bankSubmit, score: classic.bankScore,
  },
  lift: { lateJoin: true, crew: true, detail: classic.liftView, submit: classic.liftSubmit, score: classic.liftScore },
  picture: {
    crew: true, rotates: true, columns: [3, 4], deal: pictureDeal, view: pictureView, answer: pictureSubmit,
    score: pictureScore, eligible: ({ card }, player) => here(player) && player.id !== card.guide,
  },
  mood: {
    lateJoin: true, rotates: true, surprise: true, detail: classic.moodView, score: classic.moodScore,
    submit: (room, player, value) => check(validPin(value), 'Place a pin inside the map.'),
  },
  quiz: { lateJoin: true, surprise: true, detail: classic.quizView, submit: classic.quizSubmit },
  imposter: {
    lateJoin: true, crew: true, surprise: true, secret: always,
    detail: classic.imposterView, submit: classic.imposterSubmit, again: classic.imposterSteal,
    score: classic.imposterScore, eligible: classic.imposterEligible,
    stranded: ({ card, players }) => card.stage === 'steal' && !players.some(p => p.id === card.lastGuess?.id && here(p)),
  },
  draw: { lateJoin: true, rotates: true, surprise: true, secret: always, blank: true, view: classic.drawView, answer: answerWord },
  identity: { lateJoin: true, surprise: true, secret: always, view: classic.identityView, answer: answerWord },
  likely: { lateJoin: true, detail: ({ card }) => ({ prompt: card }), submit: classic.likelySubmit, score: classic.majorityScore },
  estimate: { lateJoin: true, detail: classic.estimateView, submit: classic.estimateSubmit, score: classic.estimateScore },
  dilemma: {
    lateJoin: true, detail: classic.dilemmaView,
    submit: classic.dilemmaSubmit, score: classic.majorityScore, again: startDebate,
    eligible: ({card}, player) => card.stage !== 'debate' || here(player) && card.first[player.id] !== undefined,
  },
  timeline: { lateJoin: true, detail: classic.timelineView, submit: classic.timelineSubmit },
  readroom: {
    lateJoin: true, crew: true, detail: classic.readroomView, submit: classic.readroomSubmit,
    ballot: classic.readroomBallot, score: classic.readroomScore,
  },
  punchline: {
    lateJoin: true, detail: classic.entriesView, write: classic.written(80), ballot: classic.entriesBallot,
    submit: classic.entriesSubmit, score: classic.entriesScore(500), again: startPlayoff,
    eligible: (room, player) => room.card.stage === 'playoff' ? canJudge(room.card, player) : voter(room, player),
  },
  whosaid: {
    detail: classic.whosaidView, write: classic.whosaidWrite, ballot: classic.whosaidBallot,
    submit: classic.whosaidSubmit, score: classic.whosaidScore,
  },
  mime: { lateJoin: true, rotates: true, surprise: true, secret: always, view: classic.performView, answer: refuse('Call out your guesses to the performer.') },
  flip: {
    rotates: true, surprise: true, secret: room => !room.sharedPhone, view: classic.flipView,
    answer: refuse('Call out your clues to the guesser.'), score: scoreFlipRelay,
  },
  sync: { lateJoin: true, detail: classic.syncView, answer: classic.syncAnswer, score: classic.syncScore },
  describe: { lateJoin: true, rotates: true, surprise: true, secret: always, view: classic.performView, answer: refuse('Call out your guesses to the performer.') },
  relay: { surprise: true, secret: always, deal: beginRelayLeg },
  signal: {
    lateJoin: true, crew: true, deal: arcadeDeal, detail: arcadeView, submit: arcadeSubmit, score: arcadeScore,
    eligible: ({ card }, player) => card.calls.some(call => call.to === player.id),
  },
  interval: { lateJoin: true, unpausable: true, deal: arcadeDeal, detail: arcadeView, submit: arcadeSubmit, score: arcadeScore },
  recall: { lateJoin: true, unpausable: true, deal: arcadeDeal, detail: arcadeView, submit: arcadeSubmit, score: arcadeScore },
  market: {
    lateJoin: true, secret: always, deal: marketDeal, detail: marketView, score: marketScore,
    submit: (room, player, value) => marketSubmit(value),
  },
  circuit: {
    lateJoin: true, deal: circuitDeal, detail: classic.circuitView, score: scorePaths,
    submit: ({ card }, player, value) => validatePath(card, value),
  },
  edit: {
    lateJoin: true, rotates: true, secret: always, deal: editDeal, detail: editView, ballot: publishEdit, score: editScore,
    submit: (room, player, value, { replacement }) => editSubmit(room, player, value, replacement),
    eligible: ({ card }, player) => (player.id === card.editor) === (card.stage === 'edit'),
  },
  mix: { lateJoin: true, unpausable: true, detail: classic.mixView, submit: classic.mixSubmit },
  spotlight: {
    lateJoin: true, rotates: true, detail: spotlightView, score: spotlightScore,
    submit: (room, player, value, { prediction }) => spotlightSubmit(room, player, value, prediction),
  },
  atlas: { lateJoin: true, detail: atlasView, submit: atlasSubmit, score: atlasScore },
  jobs: {
    lateJoin: true, rotates: true, secret: always, detail: classic.jobsView, submit: classic.jobsSubmit, score: classic.jobsScore,
    eligible: ({ card }, player) => (player.id === card.featured) === (card.stage === 'pitch'),
  },
  press: {
    lateJoin: true, deal: pressDeal, detail: ({ card }) => ({ pattern: card.pattern }),
    submit: (room, player, value, { points }) => pressSubmit(room, player, value, points),
  },
  train: { lateJoin: true, deal: trainDeal, detail: trainView, submit: trainSubmit, score: trainScore },
  table: {
    crew: true, ownPace: true, deal: tableDeal, detail: tableView, score: tableScore,
    answer: refuse('Use a seat offer or choose Happy here.'),
    eligible: ({ card }, player) => here(player) && card.seats.includes(player.id),
  },
  vault: {
    lateJoin: true, surprise: true, deal: vaultDeal, score: vaultScore, ballot: classic.vaultBallot,
    detail: (room, seat, reveal) => ({ ...classic.quizView(room, seat, reveal), ...vaultView(room, seat, reveal) }),
    submit: (room, player, value, { bank }) => vaultSubmit(room, player, value, bank),
  },
  mosaic: {
    untimed: true, columns: [6, 9, 12], deal: mosaicDeal, score: mosaicScore,
    view: ({ card, team }) => ({ prompt: card.prompt, mosaic: card.mosaic, team }),
  },
  museum: {
    lateJoin: true, detail: classic.museumView, write: classic.museumWrite, ballot: classic.museumBallot,
    submit: classic.entriesSubmit, score: classic.entriesScore(250, 500),
  },
  spotted: { untimed: true, deal: spottedDeal, view: spottedView },
  setlist: {
    crew: true, unpausable: true, ownPace: true, deal: setlistDeal,
    view: (room, seat) => ({ prompt: '', setlist: setlistView(room, seat) }),
    answer: refuse('Take the mic or listen for a song you know.'),
  },
  plot: {
    rotates: true, ownPace: true, oneBoard: true, deal: plotDeal,
    view: (room, seat) => ({ prompt: '', plot: plotView(room, seat) }),
    answer: refuse('Choose a picture or pass the story on.'),
  },
  buzzer: {
    untimed: true, deal: buzzerDeal,
    view: (room, seat) => ({ prompt: '', buzzer: buzzerView(room, seat) }),
  },
  shelf: {
    lateJoin: true, deal: shelfDeal, view: shelfView, submit: shelfSubmit, score: shelfScore,
    secret: ({ card }) => card?.stage === 'vote',
    eligible: ({ card }, player) => card.stage === 'vote' && Object.hasOwn(card.questions, player.id),
  },
  tales: {
    rotates: true, secret: always, deal: talesDeal, submit: talesSubmit, ballot: openTaleVote, score: talesScore,
    detail: (room, seat, reveal) => ({ tale: talesView(room, seat, reveal) }),
    eligible: ({ card }, player) => here(player) && (player.id === card.speaker) === (card.stage === 'tell'),
  },
  lens: {
    untimed: true, columns: [3, 4, 5], deal: lensDeal,
    view: (room, seat) => ({ prompt: '', lens: lensView(room, seat) }),
  },
  bill: {
    deal: billDeal, view: billView, ballot: openBillVote, score: billScore,
    answer: refuse('Submit a title or match the posters.'),
    eligible: ({ card }, player) => here(player) &&
      (card.stage === 'vote' || card.crews.some(crew => crew.director === player.id)),
  },
  rank: {
    lateJoin: true, deal: rankDeal, view: rankView, submit: rankSubmit, ballot: openRevision, score: rankScore, eligible: rankEligible,
  },
  sky: {
    crew: true, deal: skyDeal, view: skyView, submit: skySubmit, again: retrySky, score: skyScore, eligible: seated,
  },
  cross: {
    ownPace: true, oneBoard: true, deal: crossDeal, again: nextCrossTurn,
    view: ({ card }) => ({ prompt: '', stage: card.stage, cross: card.cross }),
    answer: refuse('Choose a square or check the spoken word.'),
    eligible: ({ card: { cross, stage } }, player) => here(player) &&
      player.id === (stage === 'pick' ? cross.speaker : cross.judge),
  },
  poll: { lateJoin: true, deal: pollDeal, view: pollView, submit: pollSubmit, score: pollScore },
  taxi: { crew: true, deal: taxiDeal, view: taxiView, submit: taxiSubmit, score: taxiScore },
  photo: {
    lateJoin: true, crew: true, view: mediaView, answer: mediaSubmit, ballot: openMedia, score: mediaScore, eligible: voter,
  },
  soundbooth: {
    lateJoin: true, crew: true, view: mediaView, answer: mediaSubmit, ballot: openMedia, score: mediaScore, eligible: voter,
  },
  brain: {
    crew: true, secret: always, rotates: true, surprise: true, deal: brainDeal, view: brainView,
    answer: submitBrain, ballot: openBrain, score: scoreBrain,
    eligible: ({ card }, player) => here(player) && (player.id === card.guesser) === (card.stage === 'solve'),
    stranded: ({ card, players }) => !players.some(p => here(p) && p.id === card.guesser),
  },
  receipt: {
    crew: true, secret: always, surprise: true, deal: receiptDeal, view: receiptView,
    answer: submitReceipt, ballot: openReceipt, score: scoreReceipt, eligible: (_, player) => here(player),
  },
  potato: {
    crew: true, secret: always, surprise: true, ownPace: true, deal: potatoDeal,
    view: (room, _, reveal) => potatoView(room, reveal), answer: submitPotato, score: scorePotato,
    eligible: ({ card }, player) => here(player) && player.id === card.holder,
  },
  alibi: {
    crew: true, secret: always, deal: alibiDeal, view: alibiView, answer: submitAlibi,
    ballot: openAlibi, score: scoreAlibi, eligible: (_, player) => here(player), stranded: alibiStranded,
  },
  auction: {
    crew: true, secret: always, surprise: true, ownPace: true, deal: auctionDeal,
    view: auctionView, answer: submitAuction, score: scoreAuction, eligible: canBid,
  },
  story: {
    crew: true, secret: always, deal: storyDeal, view: storyView, answer: submitStoryWord,
    ballot: nextWriter, score: scoreStory, eligible: canWrite,
  },
  dub: {
    lateJoin: true, crew: true, unpausable: true, deal: dubDeal, detail: classic.dubView, write: classic.dubWrite,
    ballot: classic.dubVote, submit: classic.entriesSubmit, score: classic.entriesScore(100), eligible: voter,
  },
  intro: {
    lateJoin: true, unpausable: true, surprise: true, deal: introDeal, view: introView, submit: introSubmit, score: introScore,
  },
  shop: {
    crew: true, secret: always, deal: shopDeal, view: shopView, submit: shopSubmit, again: nextShopPick,
    score: shopScore, eligible: seated,
  },
}

function answerWord(room, player, value, { points, left }) {
  return guessWord(room, player, value, points, left)
}

/** @returns {Rules} */
export const rulesFor = room => registry[room.game]
