import {Aperture, Atom, AudioLines, Bolt, Box, CloudLightning, Eclipse, Fingerprint, Flame, Orbit, Sparkle, Waves} from 'lucide-react'

const marks = [Bolt, Orbit, Flame, Waves, Sparkle, Atom, CloudLightning, Eclipse, Box, AudioLines, Aperture, Fingerprint]
const colors = ['#d2ff54','#77b6ff','#ff836e','#66e4d7','#c59bff','#ffb764','#93aaff','#ff93c4','#eaeaf0','#ffde62','#80e39a','#c4bfff']
export const avatarNames = ['Bolt','Orbit','Flame','Waves','Spark','Atom','Storm','Eclipse','Cube','Sound','Shutter','Fingerprint']
export {marks as avatarMarks, colors as avatarColors}

export default function Avatar({index,size=44}: {index:number;size?:number}) {
  const Mark = marks[index]??Bolt
  const color = colors[index]??colors[0]
  return <span aria-hidden="true" className="avatar" style={{width:size,height:size,background:color,color:'#16171a'}}><Mark size="56%" strokeWidth={2.2}/></span>
}
