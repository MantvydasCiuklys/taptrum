import {customLimits,friendGames,questionKey,socialKey,twoOptions} from '../shared/custom.mjs'
import type {Game} from './protocol'

export type QuizCard = {question:string;choices:string[];correct:number}
export type SecretCard = {word:string;category:string;other?:string}
export type CustomCard = string | QuizCard | SecretCard
export type CustomPack = {mode:'only'|'mix';count:number;cards?:CustomCard[];remaining?:number;used?:number[];builtinNext?:boolean;paired?:boolean}
export type FullPack = CustomPack & {cards:CustomCard[]}
export type SavedPack = FullPack & {name:string;game:Game}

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
  if(!Array.isArray(input) || !input.length) throw new CardError('Add at least one card.')
  if(input.length>customLimits.cards) throw new CardError('Use up to '+customLimits.cards+' cards per pack.')
  if(mode!=='mix' && mode!=='only') throw new CardError('Choose how to play these cards.')
  const seen=new Set<string>()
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
      if(seen.has(id)) fail('This card repeats an earlier one.')
      seen.add(id)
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

export function readLibrary(game:Game):SavedPack[] {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey(game))??'[]')
    if(!Array.isArray(saved)) return []
    return saved.flatMap(item=>{
      if(item?.game!==game || !clean(item.name))return []
      try {return [{...makePack(game,item.mode,item.cards),game,name:clean(item.name)}]}
      catch {return []}
    })
  } catch {return []}
}

export function writeLibrary(game:Game, packs:SavedPack[]){
  try {
    if(packs.length) localStorage.setItem(storageKey(game),JSON.stringify(packs))
    else localStorage.removeItem(storageKey(game))
  } catch {
    throw new Error('Can’t update saved packs in this browser. Check device storage or play without saving.')
  }
}

export function downloadPack(pack:SavedPack){
  const file=new Blob([JSON.stringify(pack,null,2)],{type:'application/json'})
  const url=URL.createObjectURL(file)
  const link=document.createElement('a')
  link.href=url
  link.download='taptrum-'+pack.game+'-'+pack.name.replace(/[^\p{L}\p{N}]+/gu,'-')+'.json'
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),30_000)
}

export async function importPack(game:Game,file:File):Promise<FullPack> {
  if(file.size>256_000) throw new Error('Choose a pack smaller than 250 KB.')
  let data
  try {data=JSON.parse(await file.text())}
  catch {throw new Error('Choose a Taptrum pack saved as a JSON file.')}
  if(data?.game!==game) throw new Error('Choose a pack for this game.')
  return makePack(game,data.mode,data.cards)
}

// Phones often reload a tab after a trip to another app, and a pack only counts once the settings
// are applied. Until then, keep the cards for this tab.
type Draft={mode:FullPack['mode'];list:CustomCard[];text:string;index:number}
const draftKey=(game:Game)=>'taptrum-pack-draft-'+game

export function readDraft(game:Game):Draft|undefined {
  try {
    const draft=JSON.parse(sessionStorage.getItem(draftKey(game))??'null') as Draft|null
    if(draft&&Array.isArray(draft.list)&&draft.list[draft.index]!==undefined&&typeof draft.text==='string')return draft
  } catch {/* Start from the pack in the room. */}
}
export function keepDraft(game:Game,draft:Draft){
  try {sessionStorage.setItem(draftKey(game),JSON.stringify(draft))}
  catch {/* Storage can be full or blocked. The editor still works. */}
}
export function dropDraft(game:Game){
  try {sessionStorage.removeItem(draftKey(game))} catch {/* Nothing was kept. */}
}
