// Audio stays on the device until the player explicitly submits a take.
// A fixed sample format gives every phone the same 3-second budget.
export const sampleRate=16000
const maxFrames=3*sampleRate
const compand=Math.log(256)

export function encode(samples:Float32Array){
  const n=Math.min(samples.length,maxFrames)
  let peak=0
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(samples[i]))
  const volume=.8/Math.max(.055,peak)
  let bytes=''
  for(let i=0;i<n;i++){
    const sample=samples[i]*volume*Math.min(1,i/96,(n-1-i)/96)
    bytes+=String.fromCharCode(128+Math.round(127*Math.sign(sample)*Math.log1p(255*Math.abs(sample))/compand))
  }
  return btoa(bytes)
}

export function decode(text:string){
  const bytes=atob(text)
  const out=new Float32Array(Math.min(bytes.length,maxFrames))
  for(let i=0;i<out.length;i++){
    const code=bytes.charCodeAt(i)-128
    out[i]=Math.sign(code)*Math.expm1(compand*Math.min(1,Math.abs(code)/127))/255
  }
  return out
}

export function downsample(input:Float32Array,rate:number){
  const step=rate/sampleRate
  const samples=new Float32Array(Math.min(maxFrames,Math.floor(input.length/step)))
  for(let i=0;i<samples.length;i++){
    const start=Math.floor(i*step),end=Math.max(start+1,Math.floor((i+1)*step))
    let sum=0
    for(let k=start;k<end;k++)sum+=input[k]
    samples[i]=sum/(end-start)
  }
  return samples
}

export const effects=['Original','Reverse','Robot','Echo'] as const
export type Effect=typeof effects[number]
export function transform(clip:string,effect:Effect){
  if(effect==='Original')return clip
  const frames=decode(clip)
  if(effect==='Reverse')return encode(frames.reverse())
  if(effect==='Robot'){
    for(let i=0;i<frames.length;i++)frames[i]*=Math.sin(i*2*Math.PI*62/sampleRate)
    return encode(frames)
  }
  const bounce=sampleRate*.19
  const wet=new Float32Array(Math.min(maxFrames,frames.length+bounce*3))
  for(let i=0;i<wet.length;i++)wet[i]=(frames[i]??0)+(i>=bounce ? .54*wet[i-bounce] : 0)
  return encode(wet)
}

export const pads=['Pop','Whoosh','Rattle','Boing','Squeak','Crash'] as const
export type Pad=typeof pads[number]
const span=sampleRate*.6

// Short original foley effects. A fixed seed keeps each preview identical.
function makePad(kind:Pad){
  const frames=new Float32Array(span)
  let seed=127,low=0,phase=0
  for(let i=0;i<span;i++){
    const t=i/sampleRate
    seed=(seed*16807)%2147483647
    const noise=seed/1073741824-1
    low+=.23*(noise-low)
    const wave=(hz:number)=>Math.sin(phase+=Math.PI*2*hz/sampleRate)
    let v=0
    switch(kind){
      case 'Pop':v=wave(1200-1060*Math.exp(-32*t))*Math.exp(-24*t);break
      case 'Whoosh':v=(low+noise*t*t)*Math.sin(Math.PI*i/span)**2;break
      case 'Rattle':v=(noise-low)*Math.exp(-48*(t%.094))*Math.exp(-t*3);break
      case 'Boing':v=wave(240+145*Math.sin(t*56)*Math.exp(-4*t)+250*Math.exp(-27*t))*Math.exp(-3.5*t);break
      case 'Squeak':v=wave(640+Math.sin(10*t)*310+75*Math.sin(t*187))*Math.min(1,9*t)*Math.exp(-6*t);break
      case 'Crash':v=(low+noise*.3+wave(160-100*t)*.35)*Math.exp(-7*t)+noise*.22*Math.exp(-10*Math.abs(t-.19));break
    }
    frames[i]=v*Math.min(1,i/56,(span-i)/480)
  }
  return frames
}

export function compose(sequence:Pad[]){
  const samples=new Float32Array(span*Math.min(5,sequence.length))
  sequence.slice(0,5).forEach((pad,i)=>samples.set(makePad(pad),i*span))
  return encode(samples)
}

export function waveform(text:string,n=42){
  const clip=decode(text)
  const bars=[]
  for(let i=0;i<n;i++){
    let peak=0
    for(let j=Math.floor(i*clip.length/n);j<(i+1)*clip.length/n;j++)peak=Math.max(peak,Math.abs(clip[j]))
    bars.push(Math.min(1,Math.sqrt(peak)*1.12))
  }
  return bars
}
