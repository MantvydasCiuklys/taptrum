import {useEffect,useSyncExternalStore} from 'react'
import {Music} from 'lucide-react'
import {backdrop} from '../../shared/music.mjs'
import type {Room} from '../protocol'
import * as music from './background'

/** Music for the shared screen. Phones never play it. On a TV, the host's choice arrives with the room. */
export default function BackgroundMusic({room}:{room:Room}){
  const on=useSyncExternalStore(music.subscribe,music.isOn)
  const mood=room.pausedMs?null:backdrop(room)
  const {music:chosen}=room
  useEffect(()=>{if(chosen!==undefined)music.turn(chosen)},[chosen])
  useEffect(()=>music.setMood(mood),[mood])
  useEffect(()=>()=>music.setMood(null),[])
  const label=on?'Turn off background music':'Play background music'
  return <button className="icon music-switch" aria-label={label} title={label} aria-pressed={on} onClick={()=>music.turn(!on)}><Music/><span>{label}</span></button>
}
