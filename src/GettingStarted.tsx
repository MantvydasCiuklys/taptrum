import {useId,useState,type ReactNode} from 'react'
import {Bolt,Check,MonitorPlay,MousePointer2,QrCode,Scan,Smartphone,Sparkle,Waves,type LucideIcon} from 'lucide-react'
import './getting-started.css'

const steps=[
  {
    title:'Open a room',Icon:MonitorPlay,
    text:<>Choose <b>Create room</b> for a shared screen or <b>Host &amp; play</b> to join in on this phone. Pick a game now or in the lobby.</>,
    illustration:'The same game selected in the Taptrum library on a monitor or a phone.',
  },
  {
    title:'Join from your phones',Icon:Scan,
    text:<>Open the invite link, scan the QR code or enter the code in <b>Join room</b>.{import.meta.env.VITE_TRANSPORT!=='cloud'&&<> Hosting on a phone? Tap <b>Play on TV</b> for a bigger screen.</>}</>,
    illustration:'A phone scans the room invitation and a player icon appears on the shared screen.',
  },
  {
    title:'Play together',Icon:Smartphone,
    text:<>When everyone’s ready, tap <b>Start game</b>. Follow the prompts on your phone. Stay in the room for the next game.</>,
    illustration:'Two phones show different answers to the same question on the shared screen.',
  },
]

const covers=['imposter','quiz','draw','likely','estimate','mime']
const colors=['#b49aff','#ff997c','#71dfcc','#7bacff']

function IconAt({icon:Icon,x,y,size,color,fill}:{
  icon:LucideIcon;x:number;y:number;size:number;color:string;fill?:string
}){
  return <g transform={'translate('+(x-size/2)+' '+(y-size/2)+') scale('+size/24+')'}>
    <Icon color={color} fill={fill||'none'}/>
  </g>
}

function Display({x,children}:{x:number;children:ReactNode}){
  return <g transform={'translate('+x+' 10)'}>
    <path d="M93 107H111L114 122H90Z" fill="#545560"/>
    <rect x="76" y="121" width="52" height="4" rx="2" fill="#92929e"/>
    <rect x="0" y="0" width="204" height="111" rx="10" fill="#33343e" stroke="#818291" strokeWidth="1.2"/>
    <rect x="4" y="4" width="196" height="102" rx="6.5" fill="#101013"/>
    {children}
  </g>
}

function Phone({x,tilt,children}:{x:number;tilt:number;children:ReactNode}){
  return <g transform={'translate('+x+' 37) rotate('+tilt+' 24 46)'}>
    <rect x="-2" y="2" width="52" height="93" rx="11" fill="#07070b" opacity=".45"/>
    <rect width="48" height="93" rx="9" fill="#33343e" stroke="#a4a4b1" strokeWidth="1.3"/>
    <rect x="2.5" y="2.5" width="43" height="88" rx="6.7" fill="#141418"/>
    <rect x="18" y="5" width="12" height="3" rx="1.5" fill="#41414b"/>
    <rect x="16" y="86" width="16" height="1.6" rx=".8" fill="#a7a7af"/>
    {children}
  </g>
}

function Library(){
  const clip=useId()
  return <>
    <defs><clipPath id={clip}><rect width="56" height="30" rx="4"/></clipPath></defs>
    <Display x={35}>
      <image href="/wordmark.svg" x="12" y="10" width="56" height="13"/>
      {[0,1,2].map(i=><circle key={i} cx={172+i*8} cy="17" r="2.4" fill="#71717b"/>)}
      {covers.map((cover,i)=><g key={cover} transform={'translate('+(12+62*(i%3))+' '+(31+37*Math.floor(i/3))+')'}>
        {cover==='quiz'&&<rect x="-2" y="-2" width="60" height="34" rx="5.5" fill="none" stroke="var(--lime)" strokeWidth="2"/>}
        <image href={'/games/256/'+cover+'.webp'} width="56" height="30" clipPath={'url(#'+clip+')'}/>
      </g>)}
      <IconAt icon={MousePointer2} x={130} y={63} size={30} color="#131316" fill="white"/>
    </Display>
    <text x="258" y="79" fill="#babac4" fontSize="14" textAnchor="middle">or</text>
    <Phone x={278} tilt={5}>
      <image href="/wordmark.svg" x="8" y="13" width="31" height="7"/>
      <rect x="5.5" y="25" width="37" height="22" rx="3" stroke="var(--lime)" strokeWidth="1.5"/>
      <image href="/games/256/quiz.webp" x="7" y="27" width="34" height="18"/>
      <image href="/games/256/draw.webp" x="7" y="53" width="34" height="18"/>
      <rect x="7" y="75" width="23" height="3" rx="1.5" fill="#58595e"/>
    </Phone>
  </>
}

function Joining(){
  const avatars=[Bolt,Waves,Sparkle]
  const inks=['#d2ff54','#77b6ff','#ff93c4']
  return <>
    <Display x={78}>
      <rect x="32" y="16" width="62" height="62" rx="7" fill="white"/>
      <IconAt icon={QrCode} x={63} y={47} size={53} color="#101013"/>
      {[0,1,2,3].map(i=><circle key={i} cx={45+12*i} cy="89" r="3.3" fill="var(--lime)"/>)}
      {avatars.map((Icon,i)=><g key={i} transform={'translate(119 '+(28+27*i)+')'}>
        <circle r="10" fill={inks[i]}/>
        <IconAt icon={Icon} x={0} y={0} size={13} color="#111115"/>
        <rect x="16" y="-2.75" width={[32,25,36][i]} height="5.5" rx="2.75" fill="#666671"/>
      </g>)}
    </Display>
    <Phone x={45} tilt={-9}>
      <IconAt icon={Scan} x={24} y={45} size={43} color="var(--lime)"/>
      <IconAt icon={QrCode} x={24} y={45} size={25} color="#f7f7fc"/>
      <path d="M6 45H42" stroke="var(--lime)" strokeWidth="1.6"/>
    </Phone>
    <Phone x={267} tilt={9}>
      <circle cx="24" cy="38" r="15" fill="var(--lime)"/>
      <IconAt icon={Bolt} x={24} y={38} size={20} color="#141418"/>
      <IconAt icon={Check} x={24} y={67} size={19} color="var(--lime)"/>
    </Phone>
  </>
}

function Answers({choice}:{choice:number}){
  return <>
    <text x="24" y="26" textAnchor="middle" fill="white" fontSize="16" fontWeight="750">?</text>
    {colors.map((color,i)=><g key={color} transform={'translate('+(6+19*(i%2))+' '+(32+21*Math.floor(i/2))+')'}>
      <rect width="17" height="18" rx="4" fill={color} opacity={choice===i?1:.42}/>
      {choice===i?<IconAt icon={Check} x={8.5} y={9} size={14} color="#15141a"/>:
        <text x="8.5" y="12.7" textAnchor="middle" fill="#15141a" fontSize="10" fontWeight="800">{'ABCD'[i]}</text>}
    </g>)}
  </>
}

function Playing(){
  return <>
    <Display x={78}>
      <rect x="26" y="13" width="152" height="3" rx="1.5" fill="#43434d"/>
      <rect x="26" y="13" width="104" height="3" rx="1.5" fill="#b49aff"/>
      <text x="102" y="42" fill="white" textAnchor="middle" fontSize="25" fontWeight="780">?</text>
      {colors.map((color,i)=><g key={color} transform={'translate('+(26+79*(i%2))+' '+(49+25*Math.floor(i/2))+')'}>
        <rect width="73" height="21" rx="5" fill="#2b2b34"/>
        <rect x="3.5" y="3.5" width="14" height="14" rx="3" fill={color}/>
        <text x="10.5" y="14" fill="#161519" fontSize="10" fontWeight="800" textAnchor="middle">{'ABCD'[i]}</text>
        <rect x="24" y="8" width={i%3===0?32:39} height="5" rx="2.5" fill="#91909e"/>
      </g>)}
    </Display>
    <Phone x={45} tilt={-9}><Answers choice={2}/></Phone>
    <Phone x={267} tilt={9}><Answers choice={1}/></Phone>
  </>
}

export default function GettingStarted(){
  const [active,select]=useState(0)
  const scene=useId()
  const Picture=[Library,Joining,Playing][active]
  return <div className="getting-started">
    <div className="guide-scene" id={scene} role="img" aria-label={steps[active].illustration}>
      <svg viewBox="0 0 360 144" aria-hidden="true">
        <ellipse cx="180" cy="133" rx="145" ry="6" fill="#060609" opacity=".54"/>
        <g className="guide-picture" key={active}><Picture/></g>
      </svg>
    </div>
    <div className="guide-steps" role="group" aria-label="Choose a step to illustrate">
      {steps.map(({title,text,Icon},i)=>
        <button key={title} type="button" aria-pressed={active===i} aria-controls={scene} onClick={()=>select(i)}>
          <span className="guide-number">{i+1}</span>
          <span className="guide-copy"><strong>{title}<Icon aria-hidden="true"/></strong>{text}</span>
        </button>
      )}
    </div>
  </div>
}
