import {introClips} from '../../shared/intro.mjs'
import type {Room} from '../protocol'

export type Clip = {rate:number; notes:Float32Array}
export type LocalSong = {title:string;file:File;start:number;clip:Clip;duration:number}

// Keep File references for re-trimming, but only cache the seven seconds of
// decoded audio needed during play. This tab is the sole source of playback.
let active:{code:string;songs:LocalSong[]}|undefined

export function saveSongs(code:string,songs:LocalSong[]){
  active={code,songs}
}

export function clearSongs(){
  active=undefined
}

export function localClip(code:string,title:string){
  return active?.code===code?active.songs.find(s=>s.title===title)?.clip:undefined
}

export function hasSongs(room:Room){
  const playlist=room.playlist
  return !!playlist?.count&&active?.code===room.code&&active.songs.length===playlist.count&&
    (!playlist.titles||playlist.titles.every(title=>!!localClip(room.code,title)))
}

export function currentSongs(room:Room){
  return hasSongs(room)?active!.songs:[]
}

const length=introClips.at(-1)!
export async function readClip(file:File,start:number){
  if(file.size>64*1024*1024)throw new Error('Choose a smaller file, up to 64 MB.')
  if(!file.size)throw new Error('This file is empty.')
  if(!window.OfflineAudioContext)throw new Error('Try a browser that supports Web Audio.')
  const decoder=new OfflineAudioContext(1,1,32000)
  const audio=await decoder.decodeAudioData(await file.arrayBuffer()).catch(()=>null)
  if(!audio)throw new Error('Can’t read this file. Try an MP3 or WAV.')
  const duration=Math.floor(audio.duration)
  if(duration<length)throw new Error('Choose a song at least 7 seconds long.')
  if(start>duration-length)throw new Error('Start at '+(duration-length)+'s or earlier.')
  const rate=audio.sampleRate
  const notes=new Float32Array(length*rate)
  // Downmix the excerpt only. Decode files one at a time in the editor.
  for(let c=0;c<audio.numberOfChannels;c++){
    const channel=audio.getChannelData(c)
    for(let i=0;i<notes.length;i++)notes[i]+=channel[start*rate+i]/audio.numberOfChannels
  }
  let peak=0
  let energy=0
  for(let i=0;i<notes.length;i++){
    peak=Math.max(peak,Math.abs(notes[i]))
    // Ignore tiny resampling transients at the end of the preview.
    if(i<1.95*rate)energy+=notes[i]**2
  }
  if(energy/(1.95*rate)<1e-6)throw new Error('Quiet opening. Pick a different start.')
  const volume=Math.min(3,.8/peak)
  for(let i=0;i<notes.length;i++)notes[i]*=volume*Math.min(1,i/(.008*rate))
  return {duration,clip:{notes,rate}}
}

// Both preview and live rounds cut the same samples with a short release.
export function playClip(ctx:AudioContext,{rate,notes}:Clip,seconds:number){
  const source=ctx.createBufferSource()
  const buffer=ctx.createBuffer(1,seconds*rate,rate)
  const data=buffer.getChannelData(0)
  data.set(notes.subarray(0,data.length))
  for(let i=0;i<rate*.05;i++)data[data.length-i-1]*=i/(rate*.05)
  source.buffer=buffer
  source.connect(ctx.destination)
  source.start()
  return source
}
