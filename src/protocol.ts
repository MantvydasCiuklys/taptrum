export type Game = keyof typeof import('../shared/games.mjs').games
export type TournamentReason='missing'|'group'|'shared'|'zero'|'split'
export type WordGame = 'identity'|'imposter'|'flip'
export type History = Partial<Record<Game,{draws:number[];recent:number[];packed?:string} | number[]>>
export type QuizLevel = 'easy'|'medium'|'hard'
export type Difficulty = QuizLevel|'mixed'|'adaptive'
export type LaunchOptions={topics?:string[];randomCategory?:boolean;difficulty?:Difficulty;rounds?:number;pace?:number;family?:boolean;playHere?:boolean;lineup?:Game[];
  custom?:import('./customData').PreparedPack}
type Supply = {size:number;fresh:number;party?:number}
export type Topic = Supply & {name:string;levels?:Record<QuizLevel,Supply>}
export type Deck = {size:number;fresh:number;topics:Topic[];alternate?:Deck}
export type Stage = 'compose'|'memorize'|'interview'|'debate'|'playoff'|'solve'|'steal'|'chooseWord'|'dispatch'|'collect'|'deliver'|'accuse'|'pick'|'judge'|'align'|'rank'|'revise'|'tell'|'study'|'clues'|'vote'|'write'|'raise'|'predict'|'sketch'|'caption'|'pin'|'retry'|'edit'|'dispute'|'pitch'|'inspect'|'guess'|'back'
export type Phase = 'lobby' | 'intro' | 'play' | 'reveal' | 'final'
export type Player = { id: string; name: string; avatar: number; score: number; connected:boolean; waveUntil?:number; resting?:boolean; team?:number; left?:boolean; eligible?:boolean; answered:boolean; gain:number } // gain only at reveal/final, else 0
export type Point = [number, number] // x 0-800, y 0-500
export type Stroke = { color:string; size:number; points:Point[] } // hex #rrggbb, 1..50
export type Ink = {position?:string} & ({op:'start'; stroke:Stroke} | {op:'add'; points:Point[]} | {op:'undo'|'clear'})
export type ChainEntry = {id?:string;text?:string;strokes?:Stroke[];leg?:number}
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
export type CloseUp={item:string;center:[number,number];choices:string[];removed:number[];stars?:number;by?:string;variation?:'turn'|'shadow'}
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
  live?: {
    phase:Phase
    round:number
    total:number
    count:number
    paused?:boolean
    variants?:Pick<Room,'closeWords'|'duo'|'lastChance'|'chooseWord'|'accuracyOnly'|'debate'|'playoffs'|'teamRelay'>
    teams?:boolean
    hold?:boolean
    scores?:(Pick<Player,'name'|'score'|'avatar'>&{winner?:boolean})[]
    quiz?:{
      question:string;choices:string[];correct?:number;fact?:string;quizArt?:string
      years?:number[];period?:string;percentages?:number[]
      credit?:{source:string;url:string;license?:string;note?:string}
    }
    estimate?:{question:string;unit:string;correct?:number;fact?:string}
  }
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
  perks?:('witnesses'|'headcount'|'lookout')[]
  file?:{
    role:'sorter'|'inspector'|'rogue'
    partner?:string
    stealing:boolean
    clues:{lane:number;seen:string[];auto:boolean;count?:number;lookout?:{id:string;lane:number}|null}[]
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
export type Award={kind:'comedian'|'bluffer'|'performer'|'guesser'|'brains'|'reader'|'hands'|'fan'|'wins'|'comeback'|'detective'|'trivia'|'artist'|'identity'|'flip';ids:string[];count:number}
export type BestLine={game:Game;prompt:string;text:string;by:string;votes:number}
export type PerformanceMark={word:string;solved:boolean;guesser?:string;foul?:boolean;referee?:string;revision?:number}
export type Room = {
  highlight?:string
  unpicked?: boolean
  family?: boolean
  locked?: boolean
  tvDistance?: boolean
  tvInvite?: 'available'|'showing'
  errands?:{
    mine?:{key:string;kind:string;text:string}
    scores:{id:string;total:number}[]
    recent:{id:string;number:number;text:string}[]
  }
  autoSeconds?:number
  flow?:{kind:'ready'|'next'|'queue';accepted?:string[];force?:'host'|'queued';held?:boolean}
  missingPlayer?:string
  watchOnly?:boolean
  hostOffer?:{id:string;key:string;until:number}
  // Seconds the running turn started with, before any extensions.
  clock?:number
  soloRounds?:{score:number;max:number;hits?:number;total?:number;off?:number}[]
  // Frame Job: one drawing at a time, and which of the player's own titles comes next.
  frame?:{artist?:string;strokes?:Stroke[];step?:number;count?:number}
  // No Echo: surviving clues, and at the reveal who wrote what and who solved it.
  echo?:{
    guessers:string[];clues:Clue[];lost:number;echoed?:boolean
    rescue?:{hint:string;lengths:number[]}
    also?:string[] // Answer alternatives, only for writers while typing.
    echoes?:{text:string;by:string[]}[];solved?:string[]
  }
  postcards?:{offers:Trip[];wall:Postcard[]}
  parcel?:ParcelCase
  collage?:{
    guide:string;items:string[];columns:number;target?:string;substitute?:string
    rows?:{id:string;board?:string;hits:number}[]
  }
  beacon?:{
    board:{size:number;entry:Point;exit:Point;mirrors:Point[]}
    angles:number[];owners:string[];changes:number
    aligned?:number;stars?:number;solution?:number[]
  }
  bags?:{
    belt:[number,number,number][];set?:number;rule?:string;tags:(string|null)[]
    quota:number;misses:number;target:number;count:number;stars?:number
    request?:{id:number;from:string;to:string;slot:number}
    moves?:{slot:number;to:string|null}[]
  }
  wake?:{
    boats:{id:string;position:number;used:number[]}[]
    hand?:number[];launchAt?:number
    ferry?:{stops:number[];at?:number}
    moves?:{id:string;speed:number;stop:number;boost:number;to:number}[]
  }
  callback?:{
    actor:string;mime:boolean;choices:(CallbackScene|{animal:string})[];cover?:boolean
    cue?:CallbackScene&{hint?:string}
    result?:{scene:CallbackScene;correct:number;votes:number[];speaker?:string}
  }
  alibi?:{
    place:string;suspects:string[];complete?:boolean;detectives?:number;solo?:boolean;interrupted?:string
    details?:{topic:string;question:string;remember?:string;options?:string[];selections?:number}[]
    report?:{topic:string;question:string;original:string;replies:(string|null)[];both:boolean;predicted:number}[]
  }
  sale?:{
    price:number;buyer?:string;bids:{id:string;price:number}[];passed:string[]
    tip?:number[];value?:number;item?:string;unit?:number;year?:number;source?:string;myBid?:number
  }
  story?:{
    order:string[];step:number;words:{id:string;text:string}[];writer?:string;target?:string
    hand?:{author:string;choices:string[]}
    report?:{author:string;target:string;played:boolean;hidden:boolean;readers:{id:string;pick:string|null;hit:boolean}[]}[]
  }
  brain?:{
    rescue?:boolean
    guesser:string;category:string;word?:string;aliases?:string[];hint?:boolean
    kept?:string[];removed?:number;length?:number;first?:string;mine?:string[]
    guess?:string;hit?:boolean;groups?:{text:string;authors:string[]}[]
  }
  receipt?:{
    label:string;year:number;unit:number;amounts?:number[];mine?:number;exact?:boolean
    correct?:number;price?:number;note?:string;source?:string
    ballot?:{amount:number;authors:string[];voters:string[]}[]
  }
  potato?:{
    holder:string;turn:number;buttons:string[];count:number;misses:number[];last?:{id:string;match:string}
    run?:number;bestRun?:number
    next?:string;readyAt?:number;correct?:number;passes?:Record<string,number>
  }
  links?:{
    places:string[];pair?:string;board?:string[];clues?:string[]
    lines?:{id:string;text:string;pair:string;solves:number;attempts:number}[]
  }
  auction?:{
    items:{name:string;icon:string}[];range:number[];copies:number;tip?:[number,number]
    sales?:{value:number;winners:{id:string;bid:number;points:number;split:boolean}[]}[]
  }
  lift?:{floors:{name:string;limit:number;points:number;deal?:{kind:'crowd'|'solo'|'full';count:number;bonus:number}}[];double:boolean}
  rink?:{
    name:string
    level:number
    target:{x:number;y:number}
    star?:{x:number;y:number}
    bumpers:{x:number;y:number;r:number}[]
    launchAt?:number
    ranking?:{id:string;distance:number;closest:boolean;gain:number;star?:'won'|'crossed'}[]
  }
  display?:boolean
  turns?:number // turns for each player, in games where everyone takes one
  setTurns?:number // in the lobby, when the host chose the turns
  nextUp?:string // whose turn follows, in games where everyone takes one
  taxi?:import('./play/taxiTypes').TaxiState
  poll?:import('./play/pollTypes').PollState
  dub?:import('./play/dubTypes').DubState
  intro?:import('./play/introTypes').IntroState
  booth?:{entries:{author?:string;votes?:number}[];mine?:number;samples?:string[]}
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
    cue?:string
    ending?:string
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
    clean?:boolean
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
    ballots?:Record<string,boolean> // Anonymous bank/risk tally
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
  replacement?:boolean
  questionReview?:{state:'control';requests:number;replace:boolean}|{state:'guest'|'requested';left:number}|{state:'keep'|'void'}
  drawCard?:number
  freshDraw?:boolean
  freshWords?:Partial<Record<WordGame,boolean>>
  wordCards?:number[]
  guestCards?:{count:number;revision:number;mine?:string[]}
  place?:{country:string;labels:Record<string,string>;coordinates?:[number,number]}
  canPause?:boolean
  // Whether the scores so far can close the game early.
  canWrapUp?:boolean
  pausedMs?:number
  waitingCount?:number
  joiningCount?:number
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
  night: {
    played:number
    wins:Record<string,number>
    games:{game:Game;winners:string[];winnerCount?:number;number:number;clubWinner?:number}[]
    tournament?:{
      active:boolean;wins:number[];teams:string[][];games:number;revision:number;crews?:boolean
      reason?:TournamentReason
      last?:{number:number;reason:TournamentReason}|{number:number;winner:number;crews:boolean;totals:number[];counts:number[]}
    }
    awards?:Award[];lines?:BestLine[]
  }
  tiebreak?:{
    stage:'offer'|'answer'|'tied'|'done'
    attempt:number;leaders:string[];question?:string;unit?:string;eligible?:string[];mine?:number
    count?:number;correct?:number;fact?:string;guesses?:Record<string,number>
  }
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
  market?: {
    size:number
    count?:number
    signs?:(''|'star'|'moon')[]
    readers?:string[][]
    hints:{index:number;text:string;orphan:boolean;spots:number[]}[]
  }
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
  signalMode?:'symbol'|'color'|'pair'
  backupCall?:{id:string;symbol:string}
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
  guessArtist?:boolean
  pace: number
  topics: string[]
  randomCategory?: boolean
  difficulty?: Difficulty
  questionDifficulty?: QuizLevel
  quizArt?:string
  deck?: Deck
  history?: History // only on host
  finishers?: string[]
  category?: string
  unit?: string // estimate
  years?: number[] // timeline reveal: years in order of choices as dealt
  imposter?: string // reveal only
  clueGuide?: {order:string[];spoken:number;revision:number}
  closeWords?: boolean
  duo?: boolean
  lastChance?: boolean
  partner?: string // only on the two bluffers’ phones
  accomplice?: string // reveal only
  oddWord?: string // reveal only
  caught?: boolean // reveal only
  lastGuess?: {id:string;text?:string;right?:boolean} // once caught, with the outcome at reveal
  role?: 'imposter'|'insider' // phone only
  stage?: Stage
  extensions: number
  performer?: string
  sharedPhone?: boolean
  teamRelay?:boolean
  flip?: {step:'ready'|'countdown'|'live';next?:string;finished?:boolean;lastWord?:string;best?:string
    teams?:string[][];stealing?:boolean;stealer?:string;stealResult?:{word:string;solved:boolean}}
  solved?: number
  passed?: number
  turnIndex?: number
  avoid?: string[]
  performance?: PerformanceMark[]
  lastMark?: PerformanceMark
  performanceFinished?: boolean
  referee?: string // Off Limits with four or more players
  matches?: {text:string;also?:string[];ids:string[]}[]
  matchRevision?:number
  canUndoMatch?:boolean
  debate?:boolean
  split?:{totals:number[];side?:number;switches?:number}
  playoffs?:boolean
  playoff?:{qualified:number[];finalists:number[]}
  jury?:{voted:number;total:number}
  respondents?: number // number of private responses in Read the Room
  authors?: string[] // reveal only, aligned with the shuffled replies
  mine?: number // index of a player's own reply
  author?: string // fact author at reveal
  secondFact?: boolean // small groups may write two
  isAuthor?: boolean // for the decoy voter only
  speakers?: string[] // player ids in clue order
  clues?: string[] // personal identity clues rendered in sequence on phone
  clueCount?: number
  clueSpent?: number
  unaided?: string[] // reveal only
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
  answers?:Record<string,number|string> // Public answers by player ID, or anonymous votes by index
  drawer?:string // id
  chooseWord?:boolean
  drawWords?:string[] // only the artist during the picker
  sentTip?:number // own suggestion after solving
  artistTip?:{index:number;count:number} // leading tip on the artist’s phone only
  word?:string //only drawer or reveal
  guesses?:{id:string; text:string; correct:boolean}[] //draw, recent 10 attempts, correct guess text hidden
}
export type Credentials = {code:string;token:string}
export type Action = {position?:string} & (
 | {type:'aim';round:number;slot:number;angle:number;previous:number}
 | {type:'tagBag';round:number;slot:number;take:boolean}
 | {type:'tagBag';round:number;slot:number;ask:string}
 | {type:'tagBag';round:number;slot:number;reply:'give'|'keep'|'cancel';request:number}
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
 | {type:'create'; game:Game;topics?:string[];unpicked?:boolean;options?:LaunchOptions;history?:History;name?:string;avatar?:number;autoAvatar?:boolean;tvCode?:string}
 | {type:'game'; game:Game;topics?:string[];options?:LaunchOptions}
 | {type:'lock'; locked:boolean}
 | {type:'tvDistance'; enabled:boolean}
 | {type:'tvInvite'; enabled:boolean}
 | {type:'highlight';page:string|null}
 | {type:'errands'; enabled:boolean}
 | {type:'dealErrand'; request:'draw'|'swap'|'leave'; key?:string}
 | {type:'completeErrand'; key:string}
 | {type:'autoAdvance';seconds:number}
 | {type:'holdAdvance';held:boolean}
 | {type:'checkReady';restartPack?:boolean}
 | {type:'ready';ready:boolean}
 | {type:'cancelReady'|'overrideReady'}
 | {type:'offerHost';id:string|null}
 | {type:'answerHost';accept:boolean;key:string}
 | {type:'join'; code:string; name:string; avatar:number;autoAvatar?:boolean;attempt?:string;back?:boolean}
 | {type:'playHere'; name:string; avatar:number;autoAvatar?:boolean}
 | {type:'profile'; name:string; avatar:number}
 | {type:'screenOnly'}
 | {type:'resume'; code:string; token:string}
 | {type:'autoNext';on:boolean}
 | {type:'wrapUp'}
 | {type:'hold';review?:boolean}
 | {type:'vote'|'extend'|'pause'|'unpause'|'begin'|'gotIt'}
 | {type:'perform';round:number;turnIndex:number;solved:boolean;guesser?:string}
 | {type:'performFix';round:number;index:number;revision:number;guesser:string|null}
 | {type:'foul';round:number;turnIndex:number}
 | {type:'flipReady'|'flipHold';round:number}
 | {type:'flipBest';round:number;id:string}
 | {type:'flipFix';round:number;index:number;solved:boolean;steal?:boolean}
 | {type:'selectPrint';index:number}
 | {type:'posterOK';allow:boolean}
 | {type:'cameo';allow:boolean}
 | {type:'playlist';titles:string[]}
 | {type:'taleLie';round:number;value:number}
 | {type:'relay'|'sketch';round:number;strokes:Stroke[]}
 | {type:'showChain';index:number;step?:number}
 | {type:'cross';round:number;op:'pick'|'pass'|'accept';slot?:number}
 | {type:'freshQuiz';seen:number[]|string|null}
 | {type:'challengeQuestion'}
 | {type:'reviewQuestion';decision:'keep'|'void'|'replace';resume?:boolean}
 | {type:'freshDraw';seen:number[]|null;recent?:number[]}
 | {type:'freshWords';game:WordGame;seen:number[]|null;recent?:number[]}
 | {type:'guestCards';revision:number;words:string[]}
 | {type:'configure';wordGrid?:WordGrid|null;restartPack?:boolean;rounds?:number;turns?:number;pace?:number;accuracyOnly?:boolean;widen?:boolean;columns?:number;topics?:string[];randomCategory?:boolean;difficulty?:Difficulty
    guestCards?:boolean
    closeWords?:boolean;duo?:boolean;lastChance?:boolean;chooseWord?:boolean;debate?:boolean;playoffs?:boolean;teamRelay?:boolean
    custom?:import('./customData').FullPack|{mode:'off'}}
 | {type:'start';intro?:boolean;widen?:boolean;restartPack?:boolean;sharedNames?:string[];chooseWord?:boolean}
 | {type:'openClue';round:number;index:number;cost:number}
 | {type:'chooseWord';round:number;index:number}
 | {type:'sketchTip';round:number;index:number}
 | {type:'guideClues';round:number;op:'start'|'done'|'stop'|'undo';revision:number;speaker?:string}
 | {type:'reviewMatches';round:number;revision:number;groups?:number[];undo?:boolean}
 | {type:'reveal'|'next'|'lobby'|'end'|'leave'}
 | {type:'queue';games:Game[];topics?:string[]}
 | {type:'tournament';request:'start'|'pause'|'resume'|'shuffle'|'move'|'reset';revision:number;id?:string}
 | {type:'tournament';request:'balance';revision:number;seats:string[]}
 | {type:'decideTie';request:'start'|'keep'|'reveal'}
 | {type:'tiebreakAnswer';value:number}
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
