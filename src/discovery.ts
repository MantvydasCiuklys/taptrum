import {games, gameIds} from './games'
import {gameLines} from './gameLines'
import {fits, needs, type Need, type Options} from './filters'
import {customGames} from '../shared/custom.mjs'
import type { Game } from './protocol'

// Use the words a group might actually say while picking a game.
const synonyms:Partial<Record<Game,string>>={
  flip:'forehead heads up headups headsup charades reverse guess clues tilt one phone pass and play accents voices impressions movies celebrities animals sports',
  callback:'charades act acting memory gestures recall animal guessing scene describe improv mime fishbowl celebrity party two passes',
  link:'link the pair secret clue writing ideas connect match association words hints pairs locations places riddle guessing',
  wake:'wake race racing boats regatta speed sailing speedboat catch up boost strategy drafting cards simultaneous prediction',
  picture:'same picture match layout tiles grid icons shapes describe listen voice build recreate teamwork puzzle co op communication pictures drawing',
  bid:'sealed bids hidden secret auction bidding gavel coins buy items strategy shopping value profit bluff',
  beacon:'cooperative visual team puzzle angle light mirrors reflect laser beam star logic escape room quiet strategy together',
  bags:'baggage check suitcases airport luggage travel conveyor belt visual puzzle coordination all together teamwork fast observation co-op spotting',
  parcel:'social deduction hidden roles spy detective werewolf mafia sabotage traitor mystery liar rogue inspector parcel thief stolen route alibi night',
  bank:'puck aim mini golf air hockey slide target curling shuffleboard ricochet bank shot bounce pool trick shots physics angle power',
  lift:'risk bluff capacity crowd push your luck elevator greed betting secret simultaneous choose strategy jackpot chances',
  mood:'friendship predict rate vibe mood pin map where would friends guess opinion preferences spectrum scale wavelength couples date night',
  taxi:'cab driving car racing co op cooperative team driver steering navigator road city directions',
  poll:'guess rank sort popularity real survey polls opinions answers percent statistics crowd family feud',
  photo:'pictures photos camera roll gallery competition challenge photo contest anonymous voting',
  dub:'someone say something sounds sound effects dubbing movie film animation video clip voice captions voiceover jokes writing funny lines',
  intro:'playlist local hits decades mp3 music guess song musical instruments sound audio melody tunes genre classical eras notes listening',
  quiz: 'family kids children junior odd but true weird facts fun surprising strange unusual nba basketball football soccer olympics formula 1 f1 books movies geography capitals technology animals quizzes quiz questions general knowledge multiple choice history sports sport music food drink world travel movie cinema television puzzles science language',
  imposter:'impostor undercover who is the imposter secret traitor spy lie lying hidden roles deception social deduction odd one out',
  draw:'family kids children junior silly scenes animals doodle draw drawing pictures art sketching artist guess the drawing',
  identity:'nba historical figures movie celebrities tv stars scientists famous celebrity people person characters guess who name clues film directors olympians bands duos musicians jobs occupations animals',
  likely:'who most likely to whos nomination friends vote voting icebreaker',
  estimate:'how much many price numbers closest numerical facts',
  dilemma:'would you rather either or preferences choices this or that 50 50 voting poll',
  timeline:'history dates years order events chronological',
  readroom:'never have i ever secrets confessions done preferences',
  punchline:'funny jokes comedy writing witty one liners fill in blank captions anonymous',
  whosaid:'anonymous facts about me stories friends icebreaker',
  mime:'charades acting mime silently actions',
  describe:'clues banned forbidden words wordplay describing speaking',
  sync:'matching minds think alike word association categories same answer mind reading',
  relay:'drawing draw telephone whispers chain story captions sketches doodle art',
  signal:'communication teamwork co op coop cooperative group symbols listening',
  interval:'timing reaction timer stopwatch hold release reflex concentration',
  recall:'memory remember sequence tiles lights order pattern',
  market:'market puzzle co-op cooperative coop pair partner two players map deduction team mystery',
  circuit:'race letters word chain connect spelling path logic tiles puzzle solo',
  tales:'two truths and a lie 2 truths 1 lie two lies truth lying stories icebreaker ice breaker get to know personal friends bluff speaking spoken story guess',
  edit:'lying fib fake fact spot lies bluff story trick friends detective',
  mix:'music tunes rhythm audio sound original songs instrument drums bass piano synth listening beat ear',
  spotlight:'friendship quiz who knows me best know friends bff couples date night hot seat predictions preferences would',
  atlas:'geography cities capital capital city capitals cities world map countries geoguess guessing places atlas travel globetrotter pin',
  jobs:'improv pitch sell object items presentation public speaking icebreaker advertisement sales product performance',
  press:'double stamp pairs duo shared sharing same phone shape pattern match puzzle partner colors colours timing controller gamepad',
  train:'whodunit detective mystery suspects evidence deduction social investigation puzzle logic cooperative co op coop train station clue solve escape room',
  table:'secret role hidden roles allies seat swap trade negotiate negotiation deal dinner bluff talk strategy',
  vault:'family kids children junior odd but true weird facts fun surprising strange unusual nba basketball history science team quiz trivia trust questions wager bank vote gamble risk reward pot streak cooperative specialist knowledge',
  mosaic:'collaborative puzzle jigsaw landscape tile match group cozy slow relaxed drop in background family kids quiet',
  museum:'obscure odd object invent fake definitions meanings dictionary word uses trick funny facts museum lie bluff believable',
  spotted:'family party bingo three in a row 3 grid line background dinner drop in ambient observation notice listen conversation slow cozy reunion',
  shop:'draft drafting item tray shop market store prices card pass trading gifts strategy collection sets match pair objects visual',
  cross:'word grid letters alphabet 2 teams two teams versus team vs team spoken categories any language custom topics tic tac toe noughts crosses lines initials',
  sky:'silent cards quiet cooperative team puzzle classic numbers higher highest card game logic symbol group co-op teamwork strategy playing cards',
  rank:'ranking debate arguing discussion tier list order opinions convincing persuasion vote anonymous scenario objects change mind',
  bill:'movie title film posters cinema captains pictures clues association 2 teams two teams versus team vs team compete groups guess',
  lens:'photo quiz picture pictures close up closeup zoom in out warmup warm up arrivals detail eyes hidden observation objects drop in early cooperative kids family quiet',
  shelf:'visual memory pictures tray disappearing objects missing thing attention details remember shelf photo items observation teamwork puzzle cooperative',
  buzzer:'buzzer buzz button fastest finger first custom quiz host trivia master score keeper scoreboard teams your questions live game show general knowledge',
  plot:'storytelling any language picture game story chain tell stories make believe role play improv characters twist illustrate vote pictures family creative',
  setlist:'singing karaoke sing name that tune hum humming music songs international any language listening challenge melody',
}
function normalize(text:string){
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

// A number needs context. "2 truths 1 lie" and "50/50" are game names to players.
const numbers='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen'.split(' ')
const amount='([1-9][0-9]{0,2}|'+numbers.join('|')+')'
const quantity=(word:string)=>Number(word)||numbers.indexOf(word)+1
const timeLimit=new RegExp('\\b(?:(?:in|for) )?(?:(?:under|within|up to|at most|less than|max) )?'+amount+' ?(?:m|mins?|minutes?)\\b(?: (?:max|or less))?','g')
const playerCount=new RegExp('\\b(?:for )?(?:(?:a )?(?:group|party|table) of )?'+amount+' ?(?:players?|people|persons?|ppl|friends|guests|participants)\\b','g')
const groupSize=new RegExp('\\b(?:(?:for )?(?:a )?(?:group|party|table) of|we are|there are|for) '+amount+'\\b(?! (?:teams?|truths?|lies?|phones?|edit|in a row))','g')
const preferences:Record<Need,RegExp>={
  taps:/\b(?:(?:no|without) (?:typing|writing|(?:a )?keyboard|text entry)|taps? only|typing free)\b/g,
  quiet:/\b(?:(?:no|without) (?:talking|speaking|sound|audio)|(?:play )?quiet(?:ly)?|silent(?= games?\b|\s*$))\b/g,
  neutral:/\b(?:(?:no|without) personal(?: questions?| stories| topics)?|nothing personal)\b/g,
  offstage:/\b(?:no|without) (?:performing|acting|performances?|public speaking)\b/g,
  visual:/\b(?:(?:mostly )?visual|little reading|less reading)\b/g,
  together:/\b(?:co ?op(?:erative)?|collaborative|work together)\b/g,
  apart:/\b(?:(?:play(?:ing)? )?(?:apart|online|remotely)|remote|(?:on|over) (?:a )?(?:video|voice) call|long distance|(?:no|without)(?: a)? shared screen)\b/g,
}

export function parseDiscovery(query:string):Options & {text:string}{
  let size=0, maxMinutes=0
  const selected:Need[]=[]
  function count(_:string,n:string){
    size=quantity(n)
    return ' '
  }
  let text=normalize(query)
    .replace(timeLimit,(_,n:string)=>{maxMinutes=quantity(n);return ' '})
    .replace(playerCount,count)
    .replace(groupSize,count)
    // Share the negation in "no talking or typing" but keep positive text such as "no typing and music".
    .replace(/\b(?:no|without) (typing|talking|speaking|acting|performing) (?:or|and) (?=typing|talking|speaking|acting|performing|personal questions|audio)/g,'no $1 no ')
  for(const {key} of needs){
    const rest=text.replace(preferences[key],(term,offset:number)=>
      term==='remote'&&text.slice(0,offset).endsWith('tv ')?term:' ')
    if(rest!==text)selected.push(key)
    text=rest
  }
  text=text.replace(/\b(?:party )?games?\b(?! show)/g,' ')
  if(size||maxMinutes||selected.length)text=text.replace(/\b(?:and|or|for|with|required|needed)\b/g,' ')
  return {text:normalize(text),size,maxMinutes,needs:selected}
}

// Index the strongest signals first. An exact title or category should beat
// an incidental mention of the same word in a game's instructions.
const index=gameIds.map(id=>{
  const game=games[id]
  const title=normalize(game.title)
  const aliases=[synonyms[id],!game.seconds?'untimed':'',game.min===1?'solo':'',
    customGames.includes(id)?'custom packs own prompts':''].join(' ')
  const fields=[title,game.tags.join(' '),aliases,game.line+' '+gameLines[id],game.rules].map(field=>normalize(field).split(' '))
  return {id,title,fields}
})

const skip=new Set(['the','is','a','an','game','games','with','for','and'])
function relevance(fields:string[][],term:string){
  const variant=term.endsWith('s')?term.slice(0,-1):term+'s'
  const exact=fields.findIndex(words=>words.includes(term)||(term.length>2&&words.includes(variant)))
  if(exact>=0)return 10-exact*2
  if(fields[0].some(word=>word.startsWith(term)))return 5
  // Keep autocomplete on curated terms, not fragments of arbitrary rule text.
  return term.length>=3&&fields.slice(1,3).some(words=>words.some(word=>word.startsWith(term)))?1:0
}

export function matchGames(keywords:string){
  const text=keywords
    .replace(/\b(?:(?:no|without)(?: a)? (?:timer|time limit|clock)|timer free)\b/g,'untimed')
    .replace(/\bsingle player\b/g,'solo')
  const parts=text.split(' ').filter(word=>word&&!skip.has(word))
  if(!parts.length)return gameIds
  const results:{id:Game;score:number}[]=[]
  for(const {id,title,fields} of index){
    const scores=parts.map(word=>relevance(fields,word))
    if(scores.includes(0))continue
    const bonus=title===text?100:title.startsWith(text)?15:0
    results.push({id,score:scores.reduce((sum,value)=>sum+value,bonus)})
  }
  return results.sort((a,b)=>b.score-a.score).map(item=>item.id)
}

export function searchGames(query:string){
  const options=parseDiscovery(query)
  return options.size>12?[]:matchGames(options.text).filter(id=>fits(id,options))
}

export function suggestion(ids:Game[],last?:Game){
  const available=ids.length>1?ids.filter(id=>id!==last):ids
  return available[Math.floor(Math.random()*available.length)]
}
