import type {Missing} from './css'

const lacks=(property:string,value:string)=>!CSS.supports(property,value)
const lacksSelector=(selector:string)=>!CSS.supports('selector('+selector+')')

// Browsers from before 2023, mostly the ones built into TVs, need help with
// the layout. Everyone else never downloads it.
export function helpOlderBrowser(){
  if(typeof CSS==='undefined'||!CSS.supports)return
  const missing:Missing={
    is:lacksSelector(':is(a)'),has:lacksSelector(':has(a)'),container:lacks('width','1cqi'),
    viewport:lacks('width','1dvh'),mix:lacks('color','color-mix(in srgb,red 50%,blue)'),transforms:lacks('translate','0'),
    ratio:lacks('aspect-ratio','1'),
    sides:lacks('inset','0'),
  }
  if(Object.values(missing).some(Boolean))void import('./page').then(({keepUp})=>keepUp(missing)).catch(()=>{})
}
