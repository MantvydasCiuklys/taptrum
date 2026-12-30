import {stemsFor} from './studio.mjs'

// The rhythm section carries the background. The melody stays far back, so a
// loop can repeat without anyone starting to hum along.
const levels=[.5,.8,1,.35]
self.onmessage=({data:track}:MessageEvent<number>)=>{
  const {stems,sampleRate}=stemsFor(track)
  const samples=stems[0].map((_,i)=>.9*Math.tanh(stems.reduce((sum,stem,n)=>sum+stem[i]*levels[n],0)))
  self.postMessage({samples,sampleRate},{transfer:[samples.buffer]})
}
