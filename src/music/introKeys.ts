import type {IntroScore} from '../play/introTypes'
import {introClips} from '../../shared/intro.mjs'

// A dry felt-key attack and two lightly detuned strings. Render once per
// round so all three cuts share the exact same notes, timing and dynamics.
const rate=32000
const semitones:Record<string,number>={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const tau=2*Math.PI
function pitch(note:string){
  const shift=note.includes('#')?1:note.includes('b')?-1:0
  const key=(Number(note.at(-1))+1)*12+semitones[note[0]]+shift
  return 440*2**((key-69)/12)
}

function strike(samples:Float32Array,at:number,duration:number,hz:number,volume:number){
  const start=Math.round(at*rate)
  const length=Math.min(Math.round(rate*(duration+.13)),samples.length-start)
  const speed=tau*hz/rate
  for(let i=0;i<length;i++){
    const phase=i*speed
    const t=i/rate
    const tone=Math.sin(phase)+.35*Math.sin(phase*1.003)
    const ring=.53*Math.sin(phase*2.001)+.25*Math.sin(phase*3.003)+.09*Math.sin(phase*4.008)
    const body=tone*Math.exp(-2.2*t)+ring*Math.exp(-6*t)
    const hammer=Math.sin(phase*6.02)*.09*Math.exp(-33*t)
    const envelope=Math.min(1,t*185,(length-i-1)/(.14*rate))
    samples[start+i]+=volume*envelope*(body+hammer)
  }
}

export function introKeys({pulse,lead,bass}:IntroScore){
  const notes=new Float32Array(rate*introClips.at(-1)!)
  for(const [text,base] of [[lead,.33],[bass,.17]] as const){
    let tick=0
    for(const entry of text.split(' ')){
      const [note,count='1']=entry.split(':')
      const at=tick*pulse/1000
      if(at>=notes.length/rate)break
      if(note!=='-')strike(notes,at,Number(count)*pulse/1000,pitch(note),base*(tick%4?0.92:1))
      tick+=Number(count)
    }
  }
  // Two quiet early reflections keep long notes warm on phone speakers.
  for(let i=notes.length-1;i>=0;i--){
    notes[i]=.86*Math.tanh(notes[i]+.16*(notes[i-2281]??0)+.07*(notes[i-3821]??0))
  }
  return {notes,rate}
}
