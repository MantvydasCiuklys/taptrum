import {games, gameIds} from './games'
import {gameLines} from './gameLines'
import {fits, needs, type Need, type Options} from './filters'
import {customGames} from '../shared/custom.mjs'
import {isFamilyGame,isFamilyTopic} from '../shared/family.mjs'
import type { Difficulty,Game } from './protocol'

export type LaunchOptions={topics?:string[];difficulty?:Difficulty;rounds?:number;pace?:number;family?:boolean;playHere?:boolean;lineup?:Game[]}

// Use the words a group might actually say while picking a game.
const synonyms:Record<Game,string>={
  brain:'same brain one word hints clues cancel duplicates decode cooperative together guess mind',
  receipt:'odd receipt real price guess cost estimation shopping numbers fake bids bluff funny facts',
  soundbooth:'sound effects mouth noises recording microphone voice dubbing audio sounds vote funny',
  alibi:'two suspects detective interrogation stories crime secret roles lie friends questions match bluff social deduction',
  auction:'auction bid bidding mystery box items clues hidden value coins strategy secret price',
  potato:'hot potato bomb tap category quick pass speed elimination timed reaction handoff',
  story:'one word story storytelling improv chain hidden goals creative objectives secret funny',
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
  quiz: 'family kids children junior odd but true weird facts fun surprising strange unusual nba basketball football soccer olympics formula 1 f1 books movies geography capitals technology animals quizzes quiz questions general knowledge multiple choice history sports sport music food drink world travel movie cinema television puzzles science language speed',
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
  interval:'timing reaction timer stopwatch hold release reflex concentration speed',
  recall:'memory remember sequence tiles lights order pattern speed',
  market:'market puzzle co-op cooperative coop pair partner two players map deduction team mystery',
  circuit:'race letters word chain connect spelling path logic tiles puzzle solo',
  tales:'two truths and a lie 2 truths 1 lie two lies truth lying stories icebreaker ice breaker get to know personal friends bluff speaking spoken story guess',
  edit:'lying fib fake fact spot lies bluff story trick friends detective',
  mix:'music tunes rhythm audio sound original songs instrument drums bass piano synth listening beat ear',
  spotlight:'friendship quiz who knows me best know friends bff couples date night hot seat predictions preferences would',
  atlas:'geography cities capital capital city capitals cities world map countries geoguess guessing places atlas travel globetrotter pin',
  jobs:'improv pitch sell object items presentation public speaking icebreaker advertisement sales product performance',
  press:'double stamp pairs duo shared sharing same one phone shape pattern match puzzle partner colors colours timing controller gamepad',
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
  buzzer:'buzzer buzz button fastest finger first custom quiz host trivia master score keeper scoreboard teams your questions live game show general knowledge speed',
  plot:'storytelling any language picture game story chain tell stories make believe role play improv characters twist illustrate vote pictures family creative',
  setlist:'singing karaoke sing name that tune hum humming music songs international any language listening challenge melody',
}
// Short, ambiguous searches should lead with the actual activity. For
// instance "talking" also appears in instructions to play in silence.
const activities=new Map<string,Game[]>([
  ['charades',['mime','callback','flip']],
  ['drawing',['draw','relay']],
  ['talking',['tales','rank','edit','table','imposter','jobs','describe','plot']],
  ['two teams',['cross','bill','buzzer']],
  ['office party',['quiz','draw','dilemma','mosaic','interval','intro','estimate']],
  ['board games',['sky','shop','cross','table','bid','auction','bank']],
  ['brain teasers',['circuit','beacon','recall','market','train','timeline']],
  ['friendship',['spotlight','whosaid','likely','mood','readroom','tales']],
])
function normalize(text:string){
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

// Only category names belong in the search index. The questions stay on
// the server, and the 18+ pack requires an explicit lobby selection.
const categories:Partial<Record<Game,string>>={
  flip:'Actions|Animals|Celebrities|Movies|Objects|Sports|Voices & accents',
  potato:'Kitchen|Nature|Geography|Games & music|Everyday things|Words & numbers',
  auction:'Real auctions|Mystery boxes',
  receipt:'Fine art|Collector sales|Tech launches|Web addresses|Sports cards|Rare finds',
  brain:'Wild things|Wings & waves|Snack break|Sweet tooth|At home|In your bag|Out & about|On the move|Dress up|Great outdoors|After hours|Tall tales',
  mood:'At work|Celebrations|Everyday chaos|Food & drink|Friends|Hot takes|Travel|What if?',
  quiz:'Airports|Albums|Animals|Bands|Books|Born the same year|Capitals|Chart hits|Chemistry|Culture|Directors|Dogs|Everyday objects|Family|Famous people|Food|Football|Formula 1|General knowledge|History|Human body|Internet domains|Islands|Jobs|Landmarks|Language|Literature|Mountains & lakes|Movies|Music|NBA|Nature|Nobel Prizes|Odd but true|Olympics|Oscars|Plants & materials|Puzzles|Science|Screen|Sport|TV shows|US cities|Video games|Vocabulary|Word meanings|World|World cities|World food|World travel',
  imposter:'Around the house|Around town|At a party|At a wedding|At school|At the airport|At the fair|At the movies|Awkward moments|Bad luck|Birds|Body parts|Camping|Cities|Drinks|Fruit|Getting around|Group chat|In the garden|In the kitchen|In your closet|Jobs|Little joys|Midnight snacks|Music|Myth and magic|Office life|On the farm|On the menu|On vacation|Pet antics|Pet peeves|Sea life|Space|Special events|Sports|Superpowers|Sweet treats|Technology|The great outdoors|Things you hear|Tools|Toys and games|Vegetables|Whodunit?|Wild animals|Wild weather|World landmarks',
  draw:'Animals|Art & music|At home|Body & style|Food & drink|Junior|Nature|Out & about|People & fantasy|Silly scenes|Sports & toys|Tools & tech',
  identity:'Animals|Bands & Duos|Celebrities|Film Directors|Folklore|Football|Historical Figures|Jobs|Literature|Movie Celebrities|Music|Myths|NBA|Olympians|Scientists & Inventors|Sports|TV Stars|Writers & Artists',
  atlas:'Africa|Asia|Europe|North America|Oceania|South America',
  spotted:'At a party|At dinner|Family visit|Game night',
  setlist:'Connections|Life|Sound|Titles & words',
  tales:'Experiences|Favorites|Growing up|Quirks',
  rank:'Everyday|Showtime|Survival|What if?',
  intro:'Classical · 1700s|Classical · 1800s|Folk & traditional|Holiday favorites|Sing-alongs',
}
const topicAliases:Record<string,string[]>={
  'Real auctions':['real sales','real items'],'Mystery boxes':['mystery box','mystery items'],
  'Sports cards':['trading cards'],'Web addresses':['domain names','domains'],'Tech launches':['tech prices'],
  NBA:['basketball','n b a'], Football:['soccer'],'Formula 1':['f1','formula one'],Sport:['sports'],
  Movies:['cinema','films','movie','film'],'TV shows':['television','tv'],'Video games':['gaming','video game'],
  'Movie Celebrities':['movie stars','film stars','actors'],'Celebrities':['celebs','celebrity'],
  'Famous people':['celebrities','celebs','celebrity'],'General knowledge':['classic trivia','general trivia'],
  'Historical Figures':['history','historic figures'],'Scientists & Inventors':['scientists','inventors'],
  'World travel':['travel'],'Food & drink':['food','drinks'], Family:['kids','children'],Junior:['kids','children'],
  'Wild animals':['animals'],'Voices & accents':['accents','voices'],'Silly scenes':['silly'],
  'Holiday favorites':['holiday','christmas'],'Folk & traditional':['folk'],'Sing-alongs':['singalong'],
}
const levelAliases:Record<string,Difficulty>={
  adaptive:'adaptive',dynamic:'adaptive',
  hard:'hard',difficult:'hard',expert:'hard',tough:'hard',challenging:'hard',
  easy:'easy',beginner:'easy',simple:'easy',medium:'medium',normal:'medium',intermediate:'medium',mixed:'mixed',
}
export function publicTopics(id:Game){
  return categories[id==='vault'?'quiz':id]?.split('|')??[]
}
function topicNames(id:Game){
  return publicTopics(id).flatMap(name=>{
    const variants=[normalize(name),normalize(name.replace(/&/g,' and ')),...topicAliases[name]??[]]
    return [...new Set(variants)].map(text=>({name,text}))
  }).sort((a,b)=>b.text.length-a.text.length)
}

export function presetLabel(options?:LaunchOptions,full=false){
  const level=options?.difficulty
  const topics=options?.topics
  const subject=topics?.length?(full?topics.join(' · '):topics[0]+(topics.length>1?' +'+(topics.length-1):'')):''
  return [level?level[0].toUpperCase()+level.slice(1):'',subject].filter(Boolean).join(' · ')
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
  apart:/\b(?:(?:play(?:ing)? )?(?:apart|online|remotely)|remote|(?:on|over) (?:a )?(?:video|voice) call|long distance|(?:no|without)(?: a)? (?:shared screen|tv|television))\b/g,
}

export function parseDiscovery(query:string):Options & {text:string}{
  let size=0, maxMinutes=0
  const selected:Need[]=[]
  function count(_:string,n:string){
    size=quantity(n)
    return ' '
  }
  let text=normalize(query)
    .replace(/\b(?:for )?me and (\d{1,2}) (?:friends|players|guests)\b/g,(_,n:string)=>Number(n)+1+' players')
    .replace(/\b(?:2|two) teams\b/g,'two teams')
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
  text=text.replace(/\b(?:party )?games?\b(?! (?:show|night|(?:and )?music))/g,(word,offset)=>/(?:video|toys and) $/.test(text.slice(0,offset))?word:' ')
    .replace(/^(?:i want |we want |can we |lets |please )?(?:to )?(?:play |find |show me |give me |suggest )/,'')
    .replace(/^(?:something|anything) /,'')
    .replace(/^(?:something|anything|all|a|an)\s*$/,'')
    .replace(/\b(?:how well do (?:we|you) know (?:each other|your friends)|who knows (?:me|you) best)\b/g,'friendship')
    .replace(/\b(?:work|company|office) part(?:y|ies)\b/g,'office party')
    .replace(/^board\s*$/,'board games')
  if(selected.includes('together'))text=text.replace(/^couch\s*$/,'')
  if(size||maxMinutes||selected.length)text=text.replace(/\b(?:and(?! games)|or|for|with|required|needed)\b/g,' ')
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
  return {id,title,fields,topics:topicNames(id),tags:game.tags.map(normalize)}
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

export const asksForFamily=(text:string)=>/^(?:family|kids?|child|children) friendly$/.test(text)
export const withoutPhones=(text:string)=>/\b(?:no|zero|without) (?:a )?(?:phones?|devices?)\b/.test(text)

export function discoveryResults(keywords:string,family=false){
  const text=keywords
    .replace(/\b(?:(?:no|without)(?: a)? (?:timer|time limit|clock)|timer free)\b/g,'untimed')
    .replace(/\bsingle player\b/g,'solo')
    .replace(/\b(?:only )?(?:one|single|shared|1) (?:phone|device|screen)\b/g,'one phone')
    .replace(/\b(?:share|sharing) (?:a |one )?phone\b/g,'one phone')
  const settings:Partial<Record<Game,LaunchOptions>>={}
  if(!text||family&&asksForFamily(text))return {ids:family?gameIds.filter(isFamilyGame):gameIds,settings}
  const activity=activities.get(text)
  if(activity)return {ids:activity.filter(id=>gameIds.includes(id)&&(!family||isFamilyGame(id))),settings}
  if(withoutPhones(text))return {ids:[],settings}
  const level=text.match(/\b(easy|beginner|simple|medium|normal|intermediate|hard|difficult|expert|tough|challenging|mixed|adaptive|dynamic)\b(?: (?:mode|difficulty|level))?/)
  const difficulty=level?levelAliases[level[1]]:undefined
  const singlePhone=/\bone phone\b/.test(text)
  const base=(level?text.replace(level[0],' '):text).replace(/\b(?:on |using )?one phone(?: only)?\b/g,' ')
  const results:{id:Game;score:number}[]=[]
  for(const {id,title,fields,topics,tags} of index){
    if(family&&!isFamilyGame(id))continue
    if(singlePhone&&id!=='flip'&&id!=='press')continue
    if(difficulty&&id!=='quiz'&&id!=='vault')continue
    let remaining=' '+base+' '
    const selection=new Map<string,number>()
    // Match full words, longest topics first. “World cities” is a single
    // deck, while “NBA and science” intentionally combines two of them.
    for(const {name,text:subject} of topics){
      const needle=' '+subject+' '
      const position=remaining.indexOf(needle)
      if(position>=0){
        remaining=remaining.replace(needle,' '.repeat(needle.length))
        if(!selection.has(name))selection.set(name,position)
      }
    }
    const selected=[...selection.keys()].sort((a,b)=>selection.get(a)!-selection.get(b)!)
    if(id==='spotted'&&selected.length>1)continue
    if(family&&selected.some(name=>!isFamilyTopic(id,name)))continue
    if(selection.size||difficulty)remaining=remaining.replace(/\b(?:on|about|in|or|category|topics?|difficulty|please)\b/g,' ')
    const parts=remaining.split(' ').filter(word=>word&&!skip.has(word))
    const scores=parts.map(word=>relevance(fields,word))
    if(scores.includes(0))continue
    if(difficulty||selection.size)settings[id]={
      ...(difficulty?{difficulty}:{}),...(selection.size?{topics:selected}:{}),
    }
    const bonus=(title===text?100:title.startsWith(text)?15:0)+(selection.size?9:0)+(tags.includes(text)?12:0)
    results.push({id,score:scores.reduce((sum,value)=>sum+value,bonus)})
  }
  return {ids:results.sort((a,b)=>b.score-a.score).map(item=>item.id),settings}
}

export function matchGames(keywords:string){
  return discoveryResults(keywords).ids
}

export function searchGames(query:string){
  const options=parseDiscovery(query)
  return options.size>12?[]:matchGames(options.text).filter(id=>fits(id,options))
}

// Suggest a correction on an empty search only. Never change somebody’s
// requested game or topic automatically.
const searchWords=new Set([
  ...index.flatMap(item=>item.fields.slice(0,3).flat()),
  ...index.flatMap(item=>item.topics.flatMap(topic=>topic.text.split(' '))),
  ...Object.keys(levelAliases),
])
function nearMatch(a:string,b:string){
  if(Math.abs(a.length-b.length)>1)return false
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  if(a.length!==b.length)return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length))
  return a.slice(i+1)===b.slice(i+1)||
    a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
}
export function spellingSuggestion(query:string,family:boolean){
  if(query.length>120)return
  const words=normalize(query).split(' ')
  for(let i=0;i<words.length;i++){
    const word=words[i]
    if(word.length<4||searchWords.has(word))continue
    for(const candidate of searchWords){
      if(candidate.length<4||!nearMatch(word,candidate))continue
      const next=words.slice()
      next[i]=candidate
      const suggestion=next.join(' ')
      const options=parseDiscovery(suggestion)
      if(discoveryResults(options.text,family).ids.some(id=>fits(id,options)))return suggestion
    }
  }
}

export function suggestion(ids:Game[],last?:Game){
  const available=ids.length>1?ids.filter(id=>id!==last):ids
  return available[Math.floor(Math.random()*available.length)]
}
