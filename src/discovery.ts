import {games, gameIds, categoryGames} from './games'
import {gameInfo} from './gameInfo'
import {holidayGames,holidayTopic} from './season'
import {searchNights} from './nightIdeas'
import {knownNames,respell,similarTo} from '../shared/known-games.mjs'
import {searchedSubjects,searchedTopic} from '../shared/search-topics.mjs'
import {fits, needs, type Need, type Options} from './filters'
import {customGames} from '../shared/custom.mjs'
import {isFamilyGame,isFamilyTopic} from '../shared/family.mjs'
import type { Difficulty,Game,LaunchOptions } from './protocol'
export type {LaunchOptions} from './protocol'

// Short, ambiguous searches should lead with the actual activity. For
// instance "talking" also appears in instructions to play in silence.
const activities=new Map<string,Game[]>([
  ['charades',['mime','callback','flip']],
  ['drawing',['draw','relay','frame']],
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
export {normalize as normalizeSearch}

// Only category names belong in the search index. The questions stay on
// the server, and the 18+ pack requires an explicit lobby selection.
const categories:Partial<Record<Game,string>>={
  flip:'Actions|Animals|Celebrities|Fantasy|Food & drink|Games & toys|Jobs|Movies|Music & dance|Objects|Perfect pairs|Places|Sayings|Sports|Voices & accents|World tour',
  mime:'Animal moves|At home|Awkward moments|Getting ready|Great outdoors|In the kitchen|Make-believe|On the job|On the move|Playtime|Sports|Stage & screen',
  describe:'Animals|Around town|At home|Body & style|Fantasy|Food & drink|Jobs & people|Nature|School & tech|Showtime|Social life|Sports & games|Travel',
  relay:'Animal antics|Food on the loose|Little disasters|Living objects|Party tricks|Pet mischief|Space & magic|Underwater|Weather & plants|Wild rides|Wings & bugs',
  potato:'Kitchen|Nature|Geography|Games & music|Everyday things|Words & numbers',
  auction:'Real auctions|Mystery boxes',
  receipt:'Fine art|Collector sales|Tech launches|Web addresses|Sports cards|Rare finds',
  brain:'Wild things|Wings & waves|Snack break|Sweet tooth|At home|In your bag|Out & about|On the move|Dress up|Great outdoors|After hours|Tall tales',
  mood:'At work|Celebrations|Everyday chaos|Food & drink|Friends|Hot takes|Travel|What if?',
  quiz:'Airports|Albums|Animals|Bands|Books|Born the same year|Capitals|Chart hits|Chemistry|Country outlines|Culture|Directors|Dogs|Everyday objects|Family|Famous people|Flags|Food|Football|Formula 1|General knowledge|History|Human body|Internet domains|Islands|Jobs|Landmarks|Language|Literature|Mountains & lakes|Movies|Music|NBA|Nature|Nobel Prizes|Odd but true|Olympics|Oscars|Plants & materials|Puzzles|Science|Screen|Sport|TV shows|US cities|Video games|Vocabulary|Word meanings|World|World cities|World food|World travel',
  imposter:'Arcade night|Around the house|Around town|At a concert|At a party|At a wedding|At school|At the airport|At the fair|At the gym|At the movies|Awkward moments|Bad luck|Beach day|Birds|Body parts|Camping|Cities|Costume party|Creature features|DIY mishaps|Drinks|Family reunion|Fruit|Getting around|Group chat|In a castle|In the garden|In the kitchen|In your closet|Jobs|Little joys|Midnight snacks|Music|Myth and magic|Office life|On the farm|On the menu|On vacation|Pet antics|Pet peeves|Road trips|Sea life|Space|Special events|Sports|Superpowers|Sweet treats|Technology|The great outdoors|Things you hear|Tools|Toys and games|Vegetables|Whodunit?|Wild animals|Wild weather|World landmarks',
  draw:'Animals|Art & music|At home|Body & style|Food & drink|Junior|Magic & mystery|Nature|Out & about|People & fantasy|Quick moves|School days|Silly scenes|Sports & toys|Time to party|Tools & tech|Wheels & wings',
  identity:'Animals|Bands & Duos|Celebrities|Film Directors|Folklore|Football|Historical Figures|Jobs|Literature|Movie Celebrities|Music|Myths|NBA|Olympians|Scientists & Inventors|Sports|TV Stars|Writers & Artists',
  atlas:'Africa|Asia|Europe|North America|Oceania|South America',
  spotted:'At a party|At dinner|Family visit|Game night',
  setlist:'Connections|Life|Sound|Titles & words',
  tales:'Experiences|Favorites|First times|Food stories|Growing up|Hidden skills|On the road|Quirks',
  rank:'Everyday|Showtime|Survival|What if?',
  intro:'Classical · 1700s|Classical · 1800s|Folk & traditional|Holiday favorites|Sing-alongs',
}
const topicAliases:Record<string,string[]>={
  [holidayTopic]:['christmas','xmas','holidays','holiday','winter','festive','new year','new years','new years eve'],
  'Real auctions':['real sales','real items'],'Mystery boxes':['mystery box','mystery items'],
  'Sports cards':['trading cards'],'Web addresses':['domain names','domains'],'Tech launches':['tech prices'],
  NBA:['basketball','n b a'], Football:['soccer'],'Formula 1':['f1','formula one'],Sport:['sports'],
  Movies:['cinema','films','movie','film'],'TV shows':['television','tv'],'Video games':['gaming','video game'],
  'Movie Celebrities':['movie stars','film stars','actors'],'Celebrities':['celebs','celebrity'],
  'Famous people':['celebrities','celebs','celebrity'],'General knowledge':['classic trivia','general trivia'],
  'Historical Figures':['history','historic figures'],'Scientists & Inventors':['scientists','inventors'],
  'World travel':['travel'],'Food & drink':['food','drinks'], Family:['kids','children'],Junior:['kids','children'],
  'Wild animals':['animals'],'Voices & accents':['accents','voices'],'Silly scenes':['silly'],
  'Animal moves':['animal','animals'],'On the job':['jobs'],'Make-believe':['fantasy'],
  'In the kitchen':['cooking','food'],'Stage & screen':['acting','movies'],'On the move':['travel'],
  'Jobs & people':['jobs'],'School & tech':['tech','school'],'Sports & games':['sports'],
  'Pet mischief':['pets','cats','dogs'],'Animal antics':['animals','wildlife'],'Food on the loose':['food'],
  'Wild rides':['cars'],'Space & magic':['fantasy'],'Living objects':['objects'],'Underwater':['sea'],
  'Wheels & wings':['cars','vehicles'],'Quick moves':['actions','gestures'],'School days':['school'],
  'Time to party':['party','birthday'],'Magic & mystery':['magic','mystery'],
  'World tour':['countries','cities','landmarks'],'Perfect pairs':['pairs','duos'],
  'Games & toys':['games','toys'],'Music & dance':['music','dance'],Fantasy:['magic','myths'],
  Sayings:['idioms','phrases'],Places:['locations'],
  'Holiday favorites':['holiday','christmas'],'Folk & traditional':['folk'],'Sing-alongs':['singalong'],
}
const levelAliases:Record<string,Difficulty>={
  adaptive:'adaptive',dynamic:'adaptive',
  hard:'hard',difficult:'hard',expert:'hard',tough:'hard',challenging:'hard',
  easy:'easy',beginner:'easy',simple:'easy',medium:'medium',normal:'medium',intermediate:'medium',mixed:'mixed',
}
export function publicTopics(id:Game){
  const names=categories[id==='vault'?'quiz':id]?.split('|')??[]
  if(holidayGames.includes(id))names.push(holidayTopic)
  return names
}
function topicNames(id:Game){
  const names=publicTopics(id)
  if(!names.length)return []
  // Build aliases once per deck. Re-normalizing every category for every
  // candidate word used to block the first paint on slower phones.
  const normalized=names.map(normalize)
  const exact=new Set(normalized)
  const aliases=new Map<string,string[]>()
  for(const word of searchedSubjects){
    const name=searchedTopic(id,word)
    if(!name||exact.has(word))continue
    const matches=aliases.get(name)??[]
    matches.push(word)
    aliases.set(name,matches)
  }
  return names.flatMap((name,i)=>{
    const variants=[normalized[i],normalize(name.replace(/&/g,' and ')),...topicAliases[name]??[],...aliases.get(name)??[]]
    return [...new Set(variants)].map(text=>({name,text}))
  }).sort((a,b)=>b.text.length-a.text.length)
}

export function presetLabel(options?:LaunchOptions,full=false){
  const level=options?.difficulty
  const topics=options?.topics
  const subject=options?.randomCategory?'Random category':
    topics?.length?(full?topics.join(' · '):topics[0]+(topics.length>1?' +'+(topics.length-1):'')):''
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
  quiet:/\b(?:(?:no|without) (?:talking|speaking|sound|audio)|(?:play )?quiet(?:ly)?(?! (?:night|table|party|game night)\b)|silent(?= games?\b|\s*$))\b/g,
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
  // A number on its own can only be the size of the group.
  const typed=normalize(query.replace(/\b18\s*\+/g,'adult')).replace(/^(?:for )?(\d{1,2})$/,'$1 players').replace(/\b(\d{1,2}) of us\b/g,'$1 players')
    .replace(/\b(kids|family|adults|teens) (\d{1,2})$/,'$1 $2 players').replace(/^(?:short|very short|fast)$/,'under 5 minutes')
  let text=typed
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
  if(selected.includes('apart')&&/^(team|friends|party|happy hour|game night)$/.test(text.trim()))text='virtual '+text.trim()
  return {text:normalize(text),size,maxMinutes,needs:selected}
}

// Index the strongest signals first. An exact title or category should beat
// an incidental mention of the same word in a game's instructions.
const index=gameIds.map(id=>{
  const game=games[id]
  const title=normalize(game.title)
  const aliases=[gameInfo[id].search,!game.seconds?'untimed':'',game.min===1?'solo':'',
    customGames.includes(id)?'custom packs own prompts':'',
    holidayGames.includes(id)?'christmas xmas new year holidays winter hanukkah festive':''].join(' ')
  const fields=[title,game.tags.join(' '),aliases,game.line+' '+gameInfo[id].line,game.rules].map(field=>normalize(field).split(' '))
  return {id,title,fields,topics:topicNames(id),tags:game.tags.map(normalize)}
})

const skip=new Set(['the','is','a','an','game','games','with','for','and',
  'fun','good','best','party','popular','teens','teenagers','adults'])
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

function literalResults(keywords:string,family:boolean){
  const text=keywords
    .replace(/\b(?:(?:no|without)(?: a)? (?:timer|time limit|clock)|timer free)\b/g,'untimed')
    .replace(/\bsingle player\b/g,'solo')
    .replace(/\b(?:only )?(?:one|single|shared|1) (?:phone|device|screen)\b/g,'one phone')
    .replace(/\b(?:share|sharing) (?:a |one )?phone\b/g,'one phone')
  const settings:Partial<Record<Game,LaunchOptions>>={}
  if(!text||family&&asksForFamily(text))return {ids:family?gameIds.filter(isFamilyGame):gameIds,settings}
  const activity=activities.get(text)
  const plans=searchNights(text)
  if(plans){
    const ids=[...new Set([...plans.flatMap(plan=>plan.ids),...(activity??[])])]
    // This exact phrase is also a Spotted category.
    if(text==='game night'&&!family){
      ids.unshift('spotted')
      settings.spotted={topics:['Game night']}
    }
    return {ids:ids.filter(id=>gameIds.includes(id)&&(!family||isFamilyGame(id))),settings}
  }
  if(activity)return {ids:activity.filter(id=>gameIds.includes(id)&&(!family||isFamilyGame(id))),settings}
  if(withoutPhones(text))return {ids:[],settings}
  const level=text.match(/\b(easy|beginner|simple|medium|normal|intermediate|hard|difficult|expert|tough|challenging|mixed|adaptive|dynamic)\b(?: (?:mode|difficulty|level))?/)
  const difficulty=level?levelAliases[level[1]]:undefined
  const random=text.match(/\b(?:(?:one |a )?random (?:category|topic)|(?:category|topic) at random)\b/)
  const singlePhone=/\bone phone\b/.test(text)
  const base=(level?text.replace(level[0],' '):text).replace(/\b(?:on |using )?one phone(?: only)?\b/g,' ')
  const results:{id:Game;score:number;passing:boolean}[]=[]
  for(const {id,title,fields,topics,tags} of index){
    if(family&&!isFamilyGame(id))continue
    if(singlePhone&&id!=='flip'&&id!=='press')continue
    if(difficulty&&id!=='quiz'&&id!=='vault')continue
    if(random&&!categoryGames.includes(id))continue
    let remaining=' '+base+' '
    if(random)remaining=remaining.replace(random[0],' ')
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
    if(selection.size||difficulty||random)remaining=remaining.replace(/\b(?:on|about|in|or|category|topics?|difficulty|please|from)\b/g,' ')
    const parts=remaining.split(' ').filter(word=>word&&!skip.has(word))
    const scores=parts.map(word=>relevance(fields,word))
    if(scores.includes(0))continue
    if(difficulty||selection.size||random)settings[id]={
      ...(difficulty?{difficulty}:{}),...(selection.size?{topics:selected}:random?{randomCategory:true}:{}),
    }
    const bonus=(title===text?100:title.startsWith(text)?15:0)+(selection.size?9:0)+(tags.includes(text)?12:0)
    results.push({id,score:scores.reduce((sum,value)=>sum+value,bonus),passing:scores.includes(2)})
  }
  const strong=results.filter(item=>!item.passing)
  return {ids:(strong.length?strong:results).sort((a,b)=>b.score-a.score).map(item=>item.id),settings}
}

// Familiar game names are directions to the closest available titles.
// Keep exact deck matches ahead of rules-only hits and never recommend
// an adult pack, or a game unavailable on this deployment.
function namedResults(text:string,family:boolean){
  const literal=literalResults(text,family)
  const similar=similarTo(text)
  if(!similar||family&&/^(?:adult|18|dirty|nsfw|spicy|after dark)$/.test(text))return literal
  const closest=(similar.games as Game[]).filter(id=>gameIds.includes(id)&&(!family||isFamilyGame(id)))
  if((similar.exact||!literal.ids.length)&&closest.length)return {
    ids:[...new Set([...closest,...literal.ids])],settings:literal.settings,
  }
  return literal
}
export function discoveryResults(keywords:string,family=false){
  const found=namedResults(keywords,family)
  if(found.ids.length||!keywords)return found
  const corrected=respell(keywords,knownNames)
  return corrected&&corrected!==keywords?namedResults(corrected,family):found
}
export function foundAsTyped(text:string,id:Game,family=false){
  return literalResults(text,family).ids.includes(id)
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
    const close=respell(word,searchWords)
    if(close){
      const next=words.slice()
      next[i]=close
      const suggestion=next.join(' ')
      const options=parseDiscovery(suggestion)
      if(discoveryResults(options.text,family).ids.some(id=>fits(id,options)))return suggestion
    }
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
