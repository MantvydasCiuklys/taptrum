// Initial and extended clocks share the same listening windows. Quick mode
// still has time for seven seconds of audio before the three-second warning.
export const introLeadIn=700
export const introClips=[2,4,7]
export function clipWindows(pace=1){
  // Quick rounds last 23s. Allow for the lead-in, playback and a UI tick
  // before the host's first countdown sound at 20s.
  return [0,4000+2000*pace,pace<1?12000:9000+5000*pace]
}
export function clipAt(elapsedMs,pace=1){
  const [,second,last]=clipWindows(pace)
  return elapsedMs>=last?2:elapsedMs>=second?1:0
}

const semitones={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
export function midiKey(note){
  const shift=note.includes('#')?1:note.includes('b')?-1:0
  return (Number(note.at(-1))+1)*12+semitones[note[0]]+shift
}

export function clipPoints(clip,accuracyOnly=false){
  return accuracyOnly?1000:[1000,700,400][clip]
}
