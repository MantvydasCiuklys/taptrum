// Taptrum's pocket band. Render four mono stems locally, then combine the
// same samples twice so that the only audible change is one missing player.
import {styleFor,mixSeconds} from '../../shared/music.mjs'

const sampleRate=32000
const tau=2*Math.PI
const hz=note=>440*Math.pow(2,(note-69)/12)
const scale=[0,2,4,5,7,9,11]
function pitch(root,step){
  return hz(root+12*Math.floor(step/7)+scale[(step%7+7)%7])
}

// Melodic intervals relative to the harmony at each eighth note. Dots are
// rests. Each phrase has a distinct pickup, accent and cadence.
const melodies=[
  '4.220.12.4240.2.',
  '.204.2.1.4.024.2',
  '0..2.4210..4.212',
  '20.4.20..24210.2',
  '.24..20.4..2.321',
  '2.124..0.21..402',
  '420.2.4.12..42.0',
  '0..4.21240.2.1.0',
  '.2.20..40.2.3.21',
  '20.2..140.4.232.',
  '0.204.201..4.210',
  '42..0.4.201.4.2.',
]
const grooves=[
  {kick:[0,4,8,12,16,20,24,28],snare:[4,12,20,28],hat:[2,6,9,10,14,18,22,26,29,30],bass:[0,6,8,13,16,19,22,24,27,30],keys:[2,6,10,14,18,22,26,30]},
  {kick:[0,6,10,16,19,23,26],snare:[4,12,20,28],hat:[0,2,4,6,8,10,13,14,16,18,20,22,24,26,29,30],bass:[0,3,6,8,11,14,16,21,24,26,30],keys:[0,5,11,16,22,27]},
  {kick:[0,3,8,14,16,24,27],snare:[4,12,20,28,31],hat:[0,2,6,7,10,14,17,18,21,22,26,30],bass:[0,5,8,11,15,16,18,22,24,27],keys:[1,4,10,17,20,25,30]},
  {kick:[0,7,10,16,22,26,30],snare:[4,12,20,28],hat:[0,2,4,6,8,10,12,14,16,18,20,22,24,26,28,30],bass:[0,4,7,10,14,16,20,23,26,28],keys:[3,6,9,13,16,21,26,31]},
]

function noiseSource(seed){
  let x=seed+793
  return ()=>{
    x^=x<<13
    x^=x>>>17
    x^=x<<5
    return x/2147483648
  }
}

// Every note has a short attack and release. A little harmonic content
// above the fundamental keeps the bass audible on compact TV speakers.
function note(stem,at,length,fn){
  const start=Math.floor(at*sampleRate)
  const n=Math.min(Math.floor(length*sampleRate),stem.length-start)
  for(let i=0;i<n;i++){
    const t=i/sampleRate
    stem[start+i]+=fn(t)*Math.min(1,i/76,(n-i-1)/270)
  }
}
function drums(stem,pattern,time,rng){
  for(const s of pattern.kick)note(stem,time(s),.35,t=>{
    const phase=tau*(56*t+2.6*(1-Math.exp(-41*t)))
    return (.76*Math.sin(phase)+.10*Math.sin(2*phase))*Math.exp(-12*t)+rng()*.23*Math.exp(-300*t)
  })
  let last=0
  for(const s of pattern.snare)note(stem,time(s),.26,t=>{
    const x=rng()
    const hiss=x-.41*last
    last=x
    const tap=s%4?.43:1
    return tap*(.26*Math.sin(tau*186*t)*Math.exp(-23*t)+.56*hiss*Math.exp(-19*t))
  })
  for(const s of pattern.hat)note(stem,time(s),.118,t=>{
    const x=rng()
    const high=x-last
    last=x
    return (s%4===2?.18:.105)*high*Math.exp(-34*t)
  })
}
function keys(stem,at,f,level){
  const omega=f*tau
  note(stem,at,.54,t=>{
    const phase=omega*t
    const fm=.68*Math.sin(phase*2.002)*Math.exp(-10*t)
    const bell=Math.sin(phase+fm)+.37*Math.sin(phase*1.004)+.15*Math.sin(phase*3)
    return level*.105*Math.min(1,t*120)*Math.exp(-6.3*t)*bell
  })
}
function bass(stem,at,length,f){
  const omega=f*tau
  note(stem,at,length,t=>{
    const phase=omega*t
    const envelope=Math.min(1,t*125)*Math.exp(-3.2*t)
    const smooth=.65*Math.sin(phase)+.51*Math.sin(2*phase)+.32*Math.sin(3*phase)+.14*Math.sin(4*phase)
    return .44*envelope*Math.tanh(1.7*smooth)
  })
}
function lead(stem,at,f,level,echo=false){
  const w=tau*f
  note(stem,at,.37,t=>{
    const p=w*t+.03*Math.sin(tau*5*t)
    const tone=Math.sin(p)+.22*Math.sin(3*p)+.14*Math.sin(2.006*p)
    return level*.228*tone*Math.exp(-7*t)*Math.min(1,t*100)
  })
  if(!echo)lead(stem,at+.24,f,level*.18,true)
}

export function stemsFor(id){
  const {root,bpm,chords,groove}=styleFor(id)
  const beat=60/bpm
  const frames=Math.floor(mixSeconds(id)*sampleRate)
  const stems=Array.from({length:4},()=>new Float32Array(frames))
  const melody=melodies[Math.floor(id/12)%melodies.length]
  const pattern=grooves[groove]
  const rng=noiseSource(id)
  const chord=step=>chords[Math.floor(step/8)]
  const time=step=>step*beat/4+(step%2&&groove%2?.018:0)
  drums(stems[0],pattern,time,rng)
  pattern.bass.forEach((s,i)=>{
    const step=chord(s)+(s%8>=5?4:0)
    const low=pitch(root-12,step)
    const frequency=low>125?low/2:low
    bass(stems[1],time(s),Math.min(.4,time(pattern.bass[i+1]??32)-time(s)-.012),frequency)
  })
  for(const s of pattern.keys){
    const tones=[0,2,4,6]
    for(const interval of tones){
      let f=pitch(root+12,chord(s)+interval)
      while(f>584)f/=2
      keys(stems[2],time(s)+interval*.002,f,1+.07*rng())
    }
  }
  for(const [i,tone] of [...melody].entries()){
    if(tone==='.')continue
    const s=i*2
    let f=pitch(root+24,chord(s)+Number(tone))
    while(f>1175)f/=2
    lead(stems[3],time(s),f,i%2?.87:1)
  }
  return {stems,sampleRate}
}

export function mix(stems,exclude=-1,solo=-1){
  const samples=new Float32Array(stems[0].length)
  for(let i=0;i<samples.length;i++){
    let sum=0
    for(let track=0;track<stems.length;track++){
      if(track!==exclude&&(solo===-1||track===solo))sum+=stems[track][i]
    }
    samples[i]=.91*Math.tanh(sum*1.25)
  }
  return samples
}
