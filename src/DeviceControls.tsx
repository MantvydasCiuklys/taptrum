import {useId,useState,useSyncExternalStore} from 'react'
import {BellDot,Contrast,Images,MonitorSmartphone,Orbit,Smartphone,Speech,Vibrate,Volume2,type LucideIcon} from 'lucide-react'
import {useLocalVoice} from './play/localVoices'
import {updateDevice,useDeviceOptions,useSystemContrast,useSystemMotion,type DeviceOptions} from './device'
import * as sound from './sound'
import {SaveApp} from './PocketAccess'
import './device.css'

type ToggleProps={
  name:string;detail:string;Icon:LucideIcon;enabled:boolean;locked?:boolean
  change:()=>void;sample?:boolean
}

function Toggle({name,detail,Icon,enabled,locked,change,sample}:ToggleProps){
  const id=useId()
  return <button className={'device-option'+(sample?' mute':'')} type="button" role="switch"
    aria-checked={enabled} aria-label={name} aria-describedby={id} disabled={locked} onClick={change}>
    <Icon aria-hidden="true"/>
    <span><b>{name}</b><small id={id}>{detail}</small></span>
    <i aria-hidden="true"/>
  </button>
}

export default function DeviceControls({home}:{home:boolean}){
  const options=useDeviceOptions()
  const systemContrast=useSystemContrast()
  const voice=useLocalVoice()
  const systemMotion=useSystemMotion()
  const audio=useSyncExternalStore(sound.onChange,sound.isEnabled)
  const [temporary,warn]=useState(false)
  function toggle(key:keyof DeviceOptions){
    warn(!updateDevice(key,!options[key]))
    if(key==='quiet'&&options.quiet&&audio)try{navigator.vibrate?.(45)}catch{/* Optional on phones. */}
  }
  const data=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
  const steady=systemMotion||options.steady
  return <section className="device-options">
    <p>Changes stay on this device.</p>
    <Toggle name="Higher contrast" Icon={Contrast} enabled={options.contrast||systemContrast} locked={systemContrast}
      detail={systemContrast?'On in your system settings.':'Brighten text and borders.'} change={()=>toggle('contrast')}/>
    <Toggle name="Highlight my turn" Icon={BellDot} enabled={options.cue} change={()=>toggle('cue')}
      detail="Show a lime bar when it’s time to answer or vote."/>
    <Toggle name="Reduce motion" Icon={Orbit} enabled={steady} locked={systemMotion} change={()=>toggle('steady')}
      detail={systemMotion?'On in your system settings.':'Skip extra animations.'}/>
    <Toggle name="Still covers" Icon={Images} enabled={steady||options.still||!!data} locked={steady||data}
      detail={steady?'On while motion is reduced.':data?'On while Data Saver is active.':'Save data in previews.'}
      change={()=>toggle('still')}/>
    <Toggle name="Game sounds" Icon={Volume2} sample enabled={audio} detail="Effects and countdowns."
      change={()=>sound.toggle()}/>
    {voice&&<Toggle name="Read trivia aloud" Icon={Speech} enabled={audio&&options.reader}
      locked={!audio} change={()=>toggle('reader')}
      detail={audio?'Use a local voice for Trivia Rush questions and results.':'Off while game sounds are muted.'}/>}
    {typeof navigator.vibrate==='function'&&<Toggle name="Vibration" Icon={Vibrate} enabled={audio&&!options.quiet}
      locked={!audio} change={()=>toggle('quiet')} detail={audio?'Feel a buzz on your turn.':'Off while game sounds are muted.'}/>}
    {navigator.wakeLock&&<Toggle name="Keep screen awake" Icon={Smartphone} enabled={!options.battery}
      detail="While you play or host." change={()=>toggle('battery')}/>}
    {home&&<SaveApp/>}
    {temporary&&<p role="status"><MonitorSmartphone/>Changes will last for this tab only.</p>}
  </section>
}
