import {previewGame} from '../shared/preview.mjs'
import {isFamilyGame} from '../shared/family.mjs'
import {gameIds} from './games'
import {familyCompatible,lineupPath,parseLineup,type Preset} from './lineupLink'
import type {Game} from './protocol'

type Preview={id?:Game;family?:boolean;preset?:Preset;issue?:'missing'|'family'|'settings'}

// Reuse the public lineup allowlist. Only the deck and difficulty can be
// selected before a room exists. No raw search, history or room data.
export function previewSetup(id:Game,family:boolean,options?:Preset){
  const preset:Preset={}
  if(options?.topics?.length)preset.topics=options.topics
  if(options?.randomCategory)preset.randomCategory=true
  if(options?.difficulty)preset.difficulty=options.difficulty
  if(!family&&!Object.keys(preset).length)return ''
  return lineupPath({ids:[id],family,preset})?.replace('/#lineup=','#setup=')
}

export function linkedPreview(familyMode:boolean,url=new URL(location.href)):Preview|undefined{
  const params=url.searchParams
  if(!params.has('game')||params.has('join'))return
  const id=previewGame(params,gameIds) as Game|undefined
  if(!id)return {issue:'missing'}
  const setup=url.hash.startsWith('#setup=')
  const family=setup&&new URLSearchParams(url.hash.slice(1)).has('family')
  if((family||familyMode)&&!isFamilyGame(id))return {issue:'family'}
  if(!setup)return {id}
  const plan=parseLineup(url.hash.replace('#setup=','#lineup='))
  if(!plan||plan.ids.length!==1||plan.ids[0]!==id||plan.preset.rounds||plan.preset.pace||
      familyMode&&!familyCompatible(plan))return {id,family,issue:'settings'}
  return {id,family,preset:plan.preset}
}
