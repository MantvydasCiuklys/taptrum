// Initial and extended clocks share the same listening windows. Quick mode
// still has time for seven seconds of audio before the three-second warning.
export const introClips=[2,4,7]
export function clipWindows(pace=1){
  return [0,4000+2000*pace,9000+5000*pace]
}
export function clipAt(elapsedMs,pace=1){
  const [,second,last]=clipWindows(pace)
  return elapsedMs>=last?2:elapsedMs>=second?1:0
}
export function clipPoints(clip,accuracyOnly=false){
  return accuracyOnly?1000:[1000,700,400][clip]
}
