import {useEffect,useSyncExternalStore} from 'react'
import {Music} from 'lucide-react'
import {backdrop} from '../../shared/music.mjs'
import type {Room} from '../protocol'
import * as music from './background'

/** The switch for music on a shared screen. Phones never play it. */
export default function BackgroundMusic({room}:{room:Room}){
  const on=useSyncExternalStore(music.subscribe,music.isOn)
  const mood=room.pausedMs?null:backdrop(room)
  useEffect(()=>music.setMood(mood),[mood])
  useEffect(()=>()=>music.setMood(null),[])
  const label=on?'Turn off background music':'Play background music'
  return <button className="icon music-switch" aria-label={label} title={label} aria-pressed={on} onClick={music.toggle}><Music/></button>
}
