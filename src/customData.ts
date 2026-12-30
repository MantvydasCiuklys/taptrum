import {customGames,customLimits,friendGames,matchingQuizCards,questionKey,socialKey,twoOptions} from '../shared/custom.mjs'
import type {Game,Room} from './protocol'

export type QuizCard = {question:string;choices:string[];correct:number}
export type SecretCard = {word:string;category:string;other?:string}
export type CustomCard = string | QuizCard | SecretCard
export type CustomPack = {mode:'only'|'mix';count:number;cards?:CustomCard[];remaining?:number;used?:number[];builtinNext?:boolean;paired?:boolean;
  progressId?:string;progressStep?:number;pending?:boolean}
export type FullPack = CustomPack & {cards:CustomCard[]}
export type SavedPack = FullPack & {name:string;game:Game}
export type PreparedPack = Pick<FullPack,'mode'|'cards'> & {progress?:{id:string;used:number[];builtinNext:boolean}}

export const examples = {
  draw: ['Drawing words', 'Pineapple\nRoller skates\nTreehouse'],
  mime: ['Actions', 'Walking a tiny dog\nPitching a tent\nMissing the bus'],
  flip: ['Words or phrases', 'Rooftop party\nDisco ball\nGroup selfie'],
  relay: ['Scenes', 'A duck orders a pizza\nA cat teaches yoga\nA ghost takes a selfie'],
  likely: ['Questions', 'Who’s most likely to bring a tent to a sleepover?\nWho’s most likely to get a pet llama?'],
  punchline: ['Prompts', 'The worst thing to hear on a first date\nA surprising use for a single sock'],
  sync: ['Categories', 'A midnight snack\nSomething in your glove box\nA rainy day activity'],
  readroom: ['Yes-or-no questions', 'Have you ever missed a flight?\nHave you ever sung in public?'],
  dilemma: ['Choices', 'Fly | Be invisible\nBeach holiday | City break'],
  photo: ['Photo prompts', 'The best meal of the year\nProof that you were really there'],
} satisfies Partial<Record<Game,string[]>>

export function blankCard(game:Game):QuizCard | SecretCard {
  return game==='quiz' ? {question:'',choices:['','','',''],correct:-1} : {word:'',category:''}
}

export class CardError extends Error {
  index:number
  constructor(message:string, index=0){super(message);this.index=index}
}

const clean = (s:unknown) => typeof s==='string'
  ? s.replace(/\s+/gu,' ').normalize('NFKC').replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069]/gu,'').trim().replace(/\s+/gu,' ')
  : ''
const visible = (s:string) => /[^\p{Cf}\p{Mn}\s]/u.test(s)
const key = (s:string) => s.toLowerCase()

// Rebuild each card from accepted fields, including when reading a local file.
export function makePack(game:Game, mode:CustomPack['mode'], input:unknown):FullPack {
  if(!customGames.includes(game))throw new CardError('This game doesn’t support custom cards.')
  if(!Array.isArray(input) || !input.length) throw new CardError('Add at least one card.')
  if(input.length>customLimits.cards) throw new CardError('Use up to '+customLimits.cards+' cards per pack.')
  if(mode!=='mix' && mode!=='only') throw new CardError('Choose how to play these cards.')
  const seen=new Map<string,number>()
  const cards=input.map((item,index):CustomCard=>{
    function fail(message:string):never {throw new CardError('Card '+(index+1)+' · '+message,index)}
    function field(value:unknown,max:number,label:string) {
      const text=clean(value)
      if(!visible(text)) fail('Enter '+label+'.')
      if([...text].length>max || text.length>256) fail('Use up to '+max+' characters for '+label+'.')
      return text
    }
    function unique(text:string){
      const id=game==='quiz'?questionKey(text):friendGames.includes(game)?socialKey(game,text):key(text)
      if(seen.has(id)) fail('This repeats card '+seen.get(id)+'.')
      seen.set(id,index+1)
    }
    if(game==='quiz'){
      const question=field(item?.question,customLimits.quiz,'a question')
      unique(question)
      const choices=['A','B','C','D'].map((letter,i)=>field(item?.choices?.[i],customLimits.choice,'answer '+letter))
      if(!Array.isArray(item.choices)||item.choices.length!==4||new Set(choices.map(key)).size!==4)
        fail('Use four different answers.')
      const correct=item.correct
      if(!Number.isInteger(correct)||correct<0||correct>3) fail('Select the correct answer.')
      return {question,choices,correct}
    }
    if(game==='imposter'){
      const word=field(item?.word,customLimits.imposter,'a secret word')
      unique(word)
      const category=field(item?.category,customLimits.hint,'a hint')
      if(item.other!==undefined&&item.other!==''){
        const other=field(item.other,customLimits.imposter,'a second word')
        if(key(word)===key(other))fail('Choose two different words.')
        return {word,category,other}
      }
      return {word,category}
    }
    const prompt=field(item,customLimits[game as keyof typeof examples],'a prompt')
    if(game==='draw' && !/[\p{L}\p{N}]/u.test(prompt)) fail('Include a letter or number in the word.')
    if(game==='dilemma' && !twoOptions(prompt)) fail('Write two different options with | between them.')
    unique(prompt)
    return prompt
  })
  const pack={mode,cards,count:cards.length}
  return game==='imposter'?{...pack,paired:cards.every(c=>typeof c==='object'&&'other' in c&&!!c.other)}:pack
}

function storageKey(game:Game){return 'taptrum-custom-'+game}

const progressId=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('')
const validIndices=(used:unknown,count:number):used is number[]=>Array.isArray(used)&&used.length<=count&&
  used.length===new Set(used).size&&used.every(i=>Number.isInteger(i)&&i>=0&&i<count)

// A revision ID ties a completed game to exactly one local copy. Editing
// the copy in another tab invalidates results from the older version.
export function savedCopy(game:Game,name:string,pack:FullPack,older?:SavedPack):SavedPack{
  const next:SavedPack={...makePack(game,pack.mode,pack.cards),game,name:clean(name)}
  if(game==='quiz'){
    next.progressId=progressId()
    next.used=older?.used?matchingQuizCards(older.cards,older.used,next.cards):[]
    next.builtinNext=!!next.used?.length&&next.mode==='mix'&&!!older?.builtinNext
  }
  return next
}

function collection(game:Game){
  const saved=JSON.parse(localStorage.getItem(storageKey(game))??'[]')
  if(!Array.isArray(saved))throw new Error('Invalid pack collection')
  const available:SavedPack[]=[]
  const unavailable:unknown[]=[]
  for(const item of saved){
    try{
      if(item?.game!==game||!clean(item.name)){unavailable.push(item);continue}
      const pack:SavedPack={...makePack(game,item.mode,item.cards),game,name:clean(item.name)}
      if(game==='quiz'&&typeof item.progressId==='string'&&/^[0-9a-f]{32}$/.test(item.progressId)&&validIndices(item.used,pack.count)){
        pack.progressId=item.progressId
        if(Number.isSafeInteger(item.progressStep)&&item.progressStep>0)pack.progressStep=item.progressStep
        pack.used=item.used
        pack.builtinNext=item.builtinNext===true
      }
      available.push(pack)
    }catch{unavailable.push(item)}
  }
  return {available,unavailable}
}

export function readLibrary(game:Game):SavedPack[] {
  try{return collection(game).available}catch{return []}
}

export function packWarning(game:Game){
  try{
    if(collection(game).unavailable.length)return 'Some saved packs use unavailable cards or settings. They’re still on this device.'
  }catch{return 'Can’t read saved packs in this browser. You can still make a new pack to play.'}
}

export function preparePack(game:Game,pack:FullPack,saved:SavedPack|undefined,resume:boolean):PreparedPack {
  const {mode,cards}=makePack(game,pack.mode,pack.cards)
  const ready:PreparedPack={mode,cards}
  if(game!=='quiz'||!saved)return ready
  const library=readLibrary(game)
  const current=library.find(p=>p.name===saved.name)
  if(!current||current.mode!==mode||JSON.stringify(current.cards)!==JSON.stringify(cards)||
    current.progressId!==saved.progressId||JSON.stringify(current.used)!==JSON.stringify(saved.used))
    throw new Error('This saved pack changed. Reopen it to check the latest cards and progress.')
  const used=resume?current.used??[]:[]
  if(used.length>=cards.length)throw new Error('This pack is complete. Start again to reshuffle it.')
  // Only the newest room may advance this local copy. A stale lobby in
  // another tab cannot move its progress back when a player reconnects.
  current.progressId=progressId()
  delete current.progressStep
  current.used??=[]
  writeLibrary(game,library)
  ready.progress={id:current.progressId,used,builtinNext:resume&&!!current.builtinNext}
  return ready
}

export function rememberQuizPack(room:Room){
  const pack=room.custom
  if(room.game!=='quiz'||room.family||!pack?.progressId||!validIndices(pack.used,pack.count))return
  const library=readLibrary('quiz')
  const saved=library.find(item=>item.progressId===pack.progressId&&item.count===pack.count&&item.mode===pack.mode)
  if(!saved||!pack.progressStep||pack.progressStep<=(saved.progressStep??0))return
  const used=pack.used.slice()
  if(pack.pending){
    const index=saved.cards.findIndex(card=>typeof card==='object'&&'question' in card&&card.question===room.prompt)
    if(index<0||used.includes(index))return
    used.push(index)
  }
  if(!used.length)return
  saved.used=used
  saved.progressStep=pack.progressStep
  saved.builtinNext=!!pack.builtinNext
  try{writeLibrary('quiz',library)}
  catch{return 'Couldn’t save pack progress on this device. You can keep playing in this room.'}
}

export function writeLibrary(game:Game, packs:SavedPack[]){
  try {
    const next=[...packs,...collection(game).unavailable]
    if(next.length) localStorage.setItem(storageKey(game),JSON.stringify(next))
    else localStorage.removeItem(storageKey(game))
  } catch {
    throw new Error('Can’t update saved packs in this browser. Check device storage or play without saving.')
  }
}

export function downloadPack(pack:SavedPack){
  // Files contain cards and their display name only. Never include the
  // device's replay cursor, a session, or extra fields from an import.
  const copy={game:pack.game,name:clean(pack.name),...makePack(pack.game,pack.mode,pack.cards)}
  const file=new Blob([JSON.stringify(copy,null,2)],{type:'application/json'})
  const url=URL.createObjectURL(file)
  const link=document.createElement('a')
  link.href=url
  link.download='taptrum-'+pack.game+'-'+pack.name.replace(/[^\p{L}\p{N}]+/gu,'-')+'.json'
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),30_000)
}

export async function importPack(game:Game|undefined,file:File):Promise<SavedPack> {
  if(file.size>256_000) throw new Error('Choose a pack smaller than 250 KB.')
  let data
  try {data=JSON.parse(await file.text())}
  catch {throw new Error('Choose a Taptrum pack saved as a JSON file.')}
  if(!customGames.includes(data?.game))throw new Error('Choose a Taptrum pack for a supported game.')
  if(game&&data.game!==game) throw new Error('Choose a pack for this game.')
  return {...makePack(data.game,data.mode,data.cards),game:data.game,name:[...clean(data.name)].slice(0,42).join('')}
}

// Phones often reload a tab after a trip to another app, and a pack only counts once the settings
// are applied. Until then, keep the cards for this tab.
type Draft={mode:FullPack['mode'];list:CustomCard[];text:string;index:number}
const draftKey=(game:Game)=>'taptrum-pack-draft-'+game

export function readDraft(game:Game):Draft|undefined {
  try {
    const draft=JSON.parse(sessionStorage.getItem(draftKey(game))??'null') as Draft|null
    if(!draft||!['only','mix'].includes(draft.mode)||typeof draft.text!=='string'||!Array.isArray(draft.list)||
      !Number.isInteger(draft.index)||!draft.list[draft.index]||draft.list.length>customLimits.cards)return
    if(game in examples)return {...draft,list:[blankCard(game)],index:0}
    if(draft.list.every(card=>card&&typeof card==='object'&&('question' in card?game==='quiz'&&
      typeof card.question==='string'&&Array.isArray(card.choices)&&card.choices.length===4&&
      card.choices.every(value=>typeof value==='string')&&Number.isInteger(card.correct):
      game==='imposter'&&typeof card.word==='string'&&typeof card.category==='string'&&
      (card.other===undefined||typeof card.other==='string'))))return draft
  } catch {/* Start from the pack in the room. */}
}
export function keepDraft(game:Game,draft:Draft){
  try {sessionStorage.setItem(draftKey(game),JSON.stringify(draft))}
  catch {/* Storage can be full or blocked. The editor still works. */}
}
export function dropDraft(game:Game){
  try {sessionStorage.removeItem(draftKey(game))} catch {/* Nothing was kept. */}
}
