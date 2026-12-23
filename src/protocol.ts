export type Game = keyof typeof import('../shared/games.mjs').games
export type History = Partial<Record<Game,{draws:number[];recent:number[];packed?:string} | number[]>>
export type QuizLevel = 'easy'|'medium'|'hard'
export type Difficulty = QuizLevel|'mixed'
type Supply = {size:number;fresh:number}
export type Topic = Supply & {name:string;levels?:Record<QuizLevel,Supply>}
export type Deck = {size:number;fresh:number;topics:Topic[];alternate?:Deck}
export type Stage = 'dispatch'|'collect'|'deliver'|'accuse'|'pick'|'judge'|'align'|'rank'|'revise'|'tell'|'study'|'clues'|'vote'|'write'|'raise'|'predict'|'sketch'|'caption'|'pin'|'retry'|'edit'|'dispute'|'pitch'|'inspect'|'guess'|'back'|'solve'|'steal'
export type Phase = 'lobby' | 'intro' | 'play' | 'reveal' | 'final'
export type Player = { id: string; name: string; avatar: number; score: number; connected:boolean; waveUntil?:number; resting?:boolean; team?:number; left?:boolean; eligible?:boolean; answered:boolean; gain:number } // gain only at reveal/final, else 0
export type Point = [number, number] // x 0-800, y 0-500
export type Stroke = { color:string; size:number; points:Point[] } // hex #rrggbb, 1..50
export type Ink = {position?:string} & ({op:'start'; stroke:Stroke} | {op:'add'; points:Point[]} | {op:'undo'|'clear'})
export type ChainEntry = {id?:string;text?:string;strokes?:Stroke[]}
export type TableGoal = {allies:string[];pair:[string,string];together:boolean;met:boolean}
export type TableOffer = {id:number;from:string;to:string}
export type Stock={item:string;price:number}
export type Shop={id:string;stock:Stock[];bonus:number}
export type MarketDay={pick:number;traders:string[];tray?:Stock[];stock?:Stock[];auto?:number[];shops?:Shop[]}
export type WordGrid={letters:string[];categories:string[]}
export type Crossing=WordGrid&{
  sides:[string[],string[]];board:number[];team:number;speaker:string;judge:string
  slot?:number;last?:{team:number;slot?:number;accepted:boolean};line?:number[];winner?:number
}
export type SkyCard={number:number;symbol:number}
export type SkyPuzzle={
  targets:number[];max:number;hand?:SkyCard[];first?:SkyCard[]
  clue?:{index:number;slot:number};previous?:string;tops?:SkyCard[];solution?:SkyCard[];order?:string
}
export type Ranking={item:string;before:number;after:number}
export type Review={items:string[];previous?:string;focus?:number;counts?:number[];rows?:Ranking[];changed?:number;ballots?:number;agreed?:boolean}
export type Recap={changed:number;ballots:number;agreed:number;best?:Ranking}
export type Crew={
  members:string[];director:string;score:number;title?:string;ideas?:string[]
  target?:number;ready?:boolean;home?:[number,number];away?:[number,number];gain?:number
}
export type CloseUp={item:string;center:[number,number];choices:string[];removed:number[];stars?:number;by?:string}
export type ShelfQuestion={
  kind:'locate'|'name'|'missing'|'neighbor'
  space?:number
  item?:string
  direction?:'above'|'below'|'to the left of'|'to the right of'
  choices?:string[]
  correct?:number
}
export type BuzzEntry={id:string;result?:'pass'|'correct'}
export type Track = {cue:string;lead:string;listener:string}
export type Reservation = {
  phase:'waiting'
  resting?:boolean
  nextRound?:boolean // joins before this game ends
  waiting:true
  me:string
  game:Game
  code:string
  serverNow:number
  guest:Pick<Player,'id'|'name'|'avatar'>
}
export type ParcelCase={
  crew:string[]
  count:number
  items:string[]
  missing:number[]
  file?:{
    role:'sorter'|'inspector'|'rogue'
    partner?:string
    stealing:boolean
    clues:{lane:number;seen:string[];auto:boolean}[]
  }
  result?:{
    rogues:string[]
    inspector:string
    votes:Record<string,number>
    leaders:string[]
    caught:boolean
    log:{rogue:string;lanes:Record<string,number>;auto:string[]}[]
  }
}
export type Trip = {id:number;place:string;from:string}
export type Postcard = Trip & {item:string;by:string}
export type CallbackScene={animal:string;item:string;action:string}
export type Clue={text:string;by?:string}
export type Award={kind:'comedian'|'bluffer'|'performer'|'guesser'|'brains'|'reader'|'hands'|'fan';ids:string[];count:number}
export type BestLine={game:Game;prompt:string;text:string;by:string;votes:number}
export type Room = {
  // Seconds the running turn started with, before any extensions.
  clock?:number
  // Frame Job: one drawing at a time, and which of the player's own titles comes next.
  frame?:{artist?:string;strokes?:Stroke[];step?:number;count?:number}
  // No Echo: surviving clues, and at the reveal who wrote what and who solved it.
  echo?:{
    guessers:string[];clues:Clue[];lost:number;echoed?:boolean
    echoes?:{text:string;by:string[]}[];solved?:string[]
  }
  postcards?:{offers:Trip[];wall:Postcard[]}
  parcel?:ParcelCase
  collage?:{
    guide:string;items:string[];columns:number;target?:string
    rows?:{id:string;board?:string;hits:number}[]
  }
  beacon?:{
    board:{size:number;entry:Point;exit:Point;mirrors:Point[]}
    angles:number[];owners:string[];changes:number
    aligned?:number;stars?:number;solution?:number[]
  }
  bags?:{
    belt:[number,number,number][];rule?:string;tags:(string|null)[]
    quota:number;misses:number;target:number;count:number;stars?:number
  }
  wake?:{
    boats:{id:string;position:number;used:number[]}[]
    hand?:number[];launchAt?:number
    moves?:{id:string;speed:number;stop:number;boost:number;to:number}[]
  }
  callback?:{
    actor:string;mime:boolean;choices:(CallbackScene|{animal:string})[];cover?:boolean
    cue?:CallbackScene&{hint?:string}
    result?:{scene:CallbackScene;correct:number;votes:number[];speaker?:string}
  }
  links?:{
    places:string[];pair?:string;board?:string[];clues?:string[]
    lines?:{id:string;text:string;pair:string;solves:number;attempts:number}[]
  }
  auction?:{
    items:{name:string;icon:string}[];range:number[];copies:number;tip?:[number,number]
    sales?:{value:number;winners:{id:string;bid:number;points:number;split:boolean}[]}[]
  }
  lift?:{floors:{name:string;limit:number;points:number}[];double:boolean}
  rink?:{
    name:string
    level:number
    target:{x:number;y:number}
    bumpers:{x:number;y:number;r:number}[]
    launchAt?:number
    ranking?:{id:string;distance:number;closest:boolean;gain:number}[]
  }
  display?:boolean
  turns?:number // turns for each player, in games where everyone takes one
  setTurns?:number // in the lobby, when the host chose the turns
  nextUp?:string // whose turn follows, in games where everyone takes one
  taxi?:import('./play/taxiTypes').TaxiState
  poll?:import('./play/pollTypes').PollState
  dub?:import('./play/dubTypes').DubState
  intro?:import('./play/introTypes').IntroState
  photo?:import('./play/photoTypes').PhotoState
  tvConnected?:boolean
  tvAway?:boolean // the linked TV dropped and may still come back
  music?:boolean // what the host chose for a connected TV
  tale?:{speaker:string;ideas?:string[];lie?:number;passed?:boolean}
  shelf?:{
    items?:string[]
    question?:ShelfQuestion
    hits?:number
    count?:number
    team?:{id:string;item:string;right:boolean;picked?:string|number}[]
  }
  buzzer?:{
    number:number
    state:'ready'|'open'|'closed'
    entries:BuzzEntry[]
    revision:number
    undo?:string
  }
  plot?:{
    chapters:{id:string;pictures:string[]}[]
    next?:string
    options:string[]
    vote?:number
    credits?:string
    votes:number
  }
  setlist?:{
    cues:string[]
    revision:number
    mic?:{id:string;index:number;until:number}
    passed:boolean
    tracks:Track[]
    total:number
    voices:string[]
  }
  spotted?:{
    card?:string[]
    marked?:number[]
    swapped?:boolean
    stats:{id:string;hits:number;lines:number}[]
    archived?:{cards:number;marks:number;lines:number;withLine:number}
    last?:{id:string;prompt:string;newLines:number}
  }
  columns?:number
  shop?:MarketDay
  cross?:Crossing
  wordGrid?:WordGrid
  sky?:SkyPuzzle
  review?:Review
  recap?:Recap
  bill?:{pictures:string[];crews:[Crew,Crew];ballot?:[number,number]}
  lens?:{tiles:CloseUp[];last?:number}
  mosaic?:{
    scene:string
    tiles:number[]
    placed:Record<string,number>
    last?:{id:string;slots:number[]}
    missed?:number
  }
  vault?:{
    bank:number
    pot:number
    eligible:string[]
    guess?:number
    banking?:boolean
    selected?:string
    tied?:string[]
    guesses?:Record<string,number>
    ballots?:Record<string,boolean>
    banked?:boolean
    stake?:number
    previousPot?:number
    won?:boolean
  }
  table?:{
    seats:string[]
    goal?:TableGoal
    goals?:TableGoal[]
    incoming?:TableOffer[]
    outgoing?:TableOffer
    swaps:[string,string][]
  }
  practice?:boolean
  hosting?:boolean
  phoneMode?:boolean
  hostAway?:'phone'|'screen'
  hostOffline?:boolean // dropped a moment ago, too soon to take over
  accuracyOnly?:boolean
  autoNext?:boolean // results move on by themselves
  widen?:boolean
  quizCard?:number
  freshQuiz?:boolean
  drawCard?:number
  freshDraw?:boolean
  place?:{country:string;labels:Record<string,string>;coordinates?:[number,number]}
  canPause?:boolean
  // Whether the scores so far can close the game early.
  canWrapUp?:boolean
  pausedMs?:number
  waitingCount?:number
  returning?:{id:string;name:string;avatar:number}[]
  lateJoin?:boolean // new players get in from the next round
  featured?:string
  axes?:[string,string,string,string]
  prediction?:number
  mutual?:[string,string][]
  custom?:import('./customData').CustomPack
  // Cards guests added for the next game, and whether this round is one.
  friendCards?:{count:number;mine:string[];held?:boolean} // held: the host's pack leaves no room for them
  fromFriend?:boolean
  // False while the host could still turn teams on.
  teams?:boolean
  // Available between games.
  queue: Game[]
  canSaveGroup?: boolean
  group?: {name:string;saved?:'yes'|'no'|'ask'}
  night: {awards?:Award[];lines?:BestLine[];played:number;wins:Record<string,number>;games:{game:Game;winners:string[];winnerCount?:number;number:number}[]}
  suggestions: {game:Game;votes:number}[]
  skipped?:Game[]
  excluded?:Game[]
  nomination?: Game
  targetMs?: number
  pattern?: string
  team?: {hits:number;total:number;perfect:number}
  train?: {
    stops:string[]
    tickets:{from:number;to:number;stamp:string}[]
    clues:string[]
    ruledOut?:(string|null)[]
    suspicion?:number
    extra?:string
  }
  market?: {size:number;count?:number;hints:{index:number;text:string;orphan:boolean;spots:number[]}[]}
  example?:string
  rare?:string[]
  editor?:string
  decoys?:string[]
  original?:string[]
  automatic?:boolean
  audio?:{track:number;missing:number}
  trackTitle?:string
  unlockAt?:number
  call?: {id:string;symbol:string}
  calls?: {from:string;to:string;symbol:string;chosen?:string;correct:boolean}[]
  gameInstance?: string
  remote?: string
  crewShortage?: 'left'|'offline'
  position?: string
  printable?:number[]
  posterOK?:boolean
  cameoOK?:boolean
  playlist?:{count:number;titles?:string[]}
  allowPosters?:boolean
  mySketches?:Stroke[][]
  chainLength?: number
  picture?: Stroke[]
  chain?: ChainEntry[]
  chainIndex?: number
  chainStep?: number
  chainCount?: number
  pace: number
  topics: string[]
  randomCategory?: boolean
  difficulty?: Difficulty
  questionDifficulty?: QuizLevel
  deck?: Deck
  history?: History // only on host
  finishers?: string[]
  category?: string
  unit?: string // estimate
  years?: number[] // timeline reveal: years in order of choices as dealt
  imposter?: string // reveal only
  closeWords?: boolean
  oddWord?: string // reveal only
  caught?: boolean // reveal only
  lastGuess?: {id:string;text?:string;right?:boolean} // once caught, with the outcome at reveal
  role?: 'imposter'|'insider' // phone only
  stage?: Stage
  extensions: number
  performer?: string
  sharedPhone?: boolean
  flip?: {step:'ready'|'countdown'|'live';next?:string;finished?:boolean;lastWord?:string;best?:string}
  solved?: number
  passed?: number
  turnIndex?: number
  avoid?: string[]
  performance?: {word:string;solved:boolean;guesser?:string;foul?:boolean}[]
  referee?: string // Off Limits with four or more players
  matches?: {text:string;also?:string[];ids:string[]}[]
  respondents?: number // number of private responses in Read the Room
  authors?: string[] // reveal only, aligned with the shuffled replies
  mine?: number // index of a player's own reply
  author?: string // fact author at reveal
  secondFact?: boolean // small groups may write two
  isAuthor?: boolean // for the decoy voter only
  speakers?: string[] // player ids in clue order
  clues?: string[] // personal identity clues rendered in sequence on phone
  identities?: Record<string,string> // identities of other players hidden on host, all at reveal
  first?: string // first correct player id for identity
  code:string
  game:Game
  phase:Phase
  players: Player[]
  me:string // 'host' or player id
  round:number // 1-based when playing
  total:number // quiz 7, likely 5, draw one each (min 2 rounds)
  endAt:number // server timestamp ms or 0
  serverNow:number
  receivedAt?:number // local snapshot arrival, before lazy gameplay loads
  prompt:string // quiz question or likely prompt
  choices?:string[] //quiz 
  correct?:number //quiz reveal
  fact?:string //quiz reveal
  answer?:number|string //own quiz index, likely vote id if answered
  answers?:Record<string,number|string> //quiz or likely at reveal mapped from player id to vote/choice 
  drawer?:string // id
  word?:string //only drawer or reveal
  guesses?:{id:string; text:string; correct:boolean}[] //draw, recent 10 attempts, correct guess text hidden
}
export type Credentials = {code:string;token:string}
export type Action = {position?:string} & (
 | {type:'aim';round:number;slot:number;angle:number;previous:number}
 | {type:'tagBag';round:number;slot:number;take:boolean}
 | {type:'wave'}
 | {type:'teams';op:'on'|'off'|'shuffle'|'switch';id?:string}
 | {type:'addCard';text:string}
 | {type:'dropCards';text?:string}
 | {type:'postcard';kind:'offer';place:string}
 | {type:'postcard';kind:'post';id:number;item:string}
 | {type:'postcard';kind:'cancel'}
 | {type:'rest';resting:boolean;id?:string}
 | {type:'buzz';number:number;op:'buzz'|'open'|'correct'|'pass'|'close'|'next'|'adjust'|'undo';revision?:number;id?:string;delta?:-1|1}
 | {type:'story';round:number;index?:number}
 | {type:'song';round:number;revision:number;op:'take'|'pass'|'know';index?:number}
 | {type:'spot';round:number;slot:number;prompt:string;op:'mark'|'clear'|'swap'}
 | {type:'title';round:number;text:string}
 | {type:'matchPosters';round:number;picks:[number,number]}
 | {type:'uncover';round:number;slot:number;pick:number;misses:number}
 | {type:'swap';round:number;slots:[number,number];pieces:[number,number]}
 | {type:'table';round:number;op:'offer';to:string}
 | {type:'table';round:number;op:'cancel'|'accept'|'decline';id:number}
 | {type:'table';round:number;op:'stay'}
 | {type:'create'|'game'; game:Game;history?:History;topics?:string[]} // 'game' switches a lobby's game without changing its code or seats
 | {type:'join'; code:string; name:string; avatar:number;autoAvatar?:boolean;attempt?:string;back?:boolean}
 | {type:'playHere'; name:string; avatar:number;autoAvatar?:boolean}
 | {type:'profile'; name:string; avatar:number}
 | {type:'screenOnly'}
 | {type:'resume'; code:string; token:string}
 | {type:'autoNext';on:boolean}
 | {type:'wrapUp'}
 | {type:'hold'}
 | {type:'vote'|'extend'|'pause'|'unpause'|'begin'|'gotIt'}
 | {type:'perform';round:number;turnIndex:number;solved:boolean;guesser?:string}
 | {type:'foul';round:number;turnIndex:number}
 | {type:'flipReady'|'flipHold';round:number}
 | {type:'flipBest';round:number;id:string}
 | {type:'flipFix';round:number;index:number;solved:boolean}
 | {type:'selectPrint';index:number}
 | {type:'posterOK';allow:boolean}
 | {type:'cameo';allow:boolean}
 | {type:'playlist';titles:string[]}
 | {type:'taleLie';round:number;value:number}
 | {type:'relay'|'sketch';round:number;strokes:Stroke[]}
 | {type:'showChain';index:number;step?:number}
 | {type:'cross';round:number;op:'pick'|'pass'|'accept';slot?:number}
 | {type:'freshQuiz';seen:number[]|string|null}
 | {type:'freshDraw';seen:number[]|null;recent?:number[]}
 | {type:'configure';wordGrid?:WordGrid|null;restartPack?:boolean;rounds?:number;turns?:number;pace?:number;accuracyOnly?:boolean;widen?:boolean;columns?:number;topics?:string[];randomCategory?:boolean;difficulty?:Difficulty;closeWords?:boolean;custom?:import('./customData').FullPack|{mode:'off'}}
 | {type:'start';intro?:boolean;widen?:boolean;restartPack?:boolean;sharedNames?:string[]}
 | {type:'reveal'|'next'|'lobby'|'end'|'leave'}
 | {type:'queue';games:Game[];topics?:string[]}
 | {type:'nominate'|'skipTonight';game:Game|null}
 | {type:'nextGame';game?:Game;begin?:boolean}
 | {type:'remote';id:string|null}
 | {type:'kick';id:string}
 | {type:'passHost';id:string;resume?:boolean}
 | {type:'takeHost'}
 | {type:'music';on:boolean}
 | {type:'letBack';id:string;allow:boolean}
 | {type:'answer';round:number;stage?:Stage; value:number|string;effect?:number;replacement?:string;second?:string;prediction?:number;bank?:boolean} //index or player id or text guess
)
// retry means a refusal is temporary, so keep any saved seat.
export type Held = {code:string;game:Game;host:boolean}
// away means the name belongs to someone whose phone is gone, and asking that
// the host has been asked to let them back in.
export type Ack = {ok:boolean;error?:string;retry?:boolean;away?:boolean;asking?:boolean;held?:Held|null; code?:string;token?:string; correct?:boolean;close?:boolean;shown?:boolean;part?:boolean}
// Both ways: "cheer", a quick reaction. Phones send its kind. Screens receive {kind,id}.
// client to server "action"(Action, ack: (Ack)=>void), "ink"(Ink) incremental, "sync"() request canvas.
// server to client "state"(Room), "closed"(string reason), "ink"(Ink) incremental (to everyone except drawer), "canvas"(Stroke[]) on join/resume/round change or sync
