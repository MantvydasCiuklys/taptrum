import {memo,useId} from 'react'
import {outline} from '../ink'
import type {DubState} from './dubTypes'

// All sets share the same camera. Keeping props in stage coordinates
// means the take can be replayed as a single shot on phones and TVs.
const sets:Record<string,string[]>={
  space:['#101039','#494781','#8ebeef','#58669c','#a799ff'],
  beach:['#fe8c96','#ffdb95','#f8c56d','#ee995f','#ff6f68'],
  airport:['#4863a2','#ffc999','#b0cbe1','#6780a2','#7ebdff'],
  diner:['#953f56','#ff9d67','#a9dbc9','#589b98','#fe954a'],
  palace:['#41182c','#b24b49','#ffc160','#ac5538','#ef757d'],
  news:['#16234f','#5552b2','#99afe8','#5963a2','#79dce8'],
  stage:['#1e1438','#54368a','#bb79a3','#502a69','#e5a2e9'],
  reef:['#30c5da','#085485','#54c0ba','#18757f','#ffbe64'],
}

function Skyline({set}:{set:string}){
  if(set==='stage')return <>
    <path className="dub-spot" d="M467 -12L344 246H634L516 -12Z" fill="#fff2b7" opacity=".25"/>
    <path d="M313 0L85 245H296L362 0Z" fill="#dfcaff" opacity=".2"/>
    {Array.from({length:19},(_,i)=><circle key={i} cx={90+i*30} cy="17" r="5" fill="#fff4a9"/>)}
    {[false,true].map(right=><g key={+right} transform={right?'translate(720 0) scale(-1 1)':undefined}>
      <path d="M0 0H217Q183 104 68 141Q103 159 91 248H0Z" fill="#a0214c"/>
      <path d="M63 0Q69 93 32 143Q42 187 35 249H58Q61 173 42 145Q90 112 108 0M156 0Q123 96 59 135Q164 80 183 0" fill="#d74665"/>
      <path d="M0 138L73 140M201 0Q163 102 69 139" fill="none" stroke="#ffcb68" strokeWidth="7"/>
      <circle cx="68" cy="142" r="11" fill="#ffdd82"/>
    </g>)}
  </>
  if(set==='reef')return <>
    <path d="M325 0L152 211L380 0H437L315 169L505 0H557L386 238L669 0Z" fill="#c7ffec" opacity=".21"/>
    <path d="M0 169Q35 115 118 176T290 185T457 211T609 190T720 151V260H0Z" fill="#115478"/>
    {[0,1,2].map(i=><g transform={['translate(39 231)','translate(632 239) scale(.57)','translate(693 232) scale(1.3)'][i]} key={i}>
      <path d="M0 22V-80M0 -29Q-30 -27 -30 -63M0 -47Q24 -51 24 -82" fill="none" stroke={i===2?'#e87780':'#44b4b6'} strokeWidth="15" strokeLinecap="round"/>
      <circle cy="-83" r="10" fill="#ffcc81"/>
    </g>)}
    <path d="M0 220Q72 204 177 232Q266 192 374 224Q433 246 606 225T720 232V255H0Z" fill="#368e99"/>
    <g className="dub-bubbles" fill="#f3ffff" fillOpacity=".15" stroke="#c2fffb" strokeWidth="3" opacity=".74">
      {[[56,117,10],[82,94,6],[54,82,4],[598,50,14],[611,17,7],[657,127,9],[671,95,6],[330,195,6],[356,170,11]].map(([x,y,r])=>
        <circle key={x} cx={x} cy={y} r={r}/>)}
    </g>
  </>
  if(set==='space')return <>
    {Array.from({length:45},(_,i)=><circle key={i} cx={(i*137)%746} cy={i*i*31%241} r={i%3*.55+1} fill="#e2ecff" opacity={i%2?.5:.8}/>)}
    <circle cx="613" cy="73" r="44" fill="#ec8882"/>
    <path d="M578 47Q608 85 655 83" fill="none" stroke="#fdaba0" strokeWidth="13"/>
    <ellipse cx="613" cy="73" rx="72" ry="15" fill="none" stroke="#ffe597" strokeWidth="6" transform="rotate(-21 613 73)"/>
    <circle cx="429" cy="734" r="535" fill="#5697dd" stroke="#83e9fb" strokeWidth="12"/>
    <path d="M0 50Q0 24 30 24H690Q720 24 720 54M0 0L42 272M720 0L678 272" fill="none" stroke="#212345" strokeWidth="20"/>
  </>
  if(set==='beach')return <>
    <circle cx="539" cy="127" r="69" fill="#ffefb5"/>
    <path d="M0 164H720V276H0Z" fill="#41c8c0"/>
    <path d="M0 168Q70 153 143 171T294 170T458 171T620 169T745 170M35 222Q81 214 169 220T348 218T606 220T740 220" fill="none" stroke="#94efdb" strokeWidth="6"/>
    <path d="M0 267Q270 188 510 242T756 240V288H0Z" fill="#ffe2a3"/>
    <path d="M744 263Q600 115 645 19" fill="none" stroke="#663948" strokeWidth="40"/>
    <path d="M643 28Q513 -16 460 72Q529 41 607 47Q488 63 499 138Q545 67 630 60Q578 116 619 147Q617 75 649 61Q684 125 735 111L738 -7H570Z" fill="#165861"/>
    <path d="M293 64Q310 56 319 75Q330 54 351 62M378 90Q389 85 395 96Q402 82 417 87" stroke="#7b434b" fill="none" strokeWidth="5" strokeLinecap="round"/>
  </>
  if(set==='airport')return <>
    <circle cx="592" cy="143" r="45" fill="#ffdc96"/>
    <path d="M0 182H43V120H83V151H187V183H288V157H332V146H401V172H541V159H625V119H691V171H720V245H0Z" fill="#48557a"/>
    <path d="M0 207H720M0 241H720" stroke="#767ca0" strokeWidth="21"/>
    <path d="M0 205H720" stroke="#ffd889" strokeWidth="6" strokeDasharray="36 38"/>
    <g className="dub-plane"><path d="M364 116L337 87H349L379 104H430L402 64H415L461 104H496Q531 115 496 119H385Z" transform="rotate(-14 425 116)" fill="#ffedd9"/></g>
    <path d="M0 25H720M56 0V276M322 0V276M660 0V276" stroke="#34405b" strokeWidth="13"/>
    <path d="M0 239H720" stroke="#2b334f" strokeWidth="30"/>
  </>
  if(set==='palace')return <>
    {Array.from({length:10},(_,i)=><path key={i} d={'M'+i*80+' 0v274'} stroke="#441530" strokeWidth="34" opacity=".39"/>)}
    <path d="M0 0Q180 186 360 0Q540 186 720 0" fill="#911f43" stroke="#ffca78" strokeWidth="8"/>
    {[60,660].map(x=><g key={x}>
      <rect x={x-23} y="61" width="46" height="218" fill="#e3ac73"/>
      <rect x={x-14} y="61" width="10" height="218" fill="#ffe2aa"/>
      <rect x={x-36} y="37" width="72" height="33" rx="11" fill="#ffce73"/>
      <path d={'M'+(x-28)+' 44h56'} stroke="#ffefb8" strokeWidth="5"/>
    </g>)}
    <path d="M360 28L383 84L360 140L337 84Z" fill="#ffc36d"/><path d="M360 55L371 84L360 113L349 84Z" fill="#f9737b"/>
  </>
  if(set==='diner')return <>
    <path d="M0 100H720V275H0Z" fill="#83b5ae"/>
    {Array.from({length:15},(_,i)=><path key={i} d={'M'+i*50+' 100v175'} stroke="#5d938c" strokeWidth="3"/>)}
    <path d="M0 141H720M0 192H720M0 243H720" stroke="#5d938c" strokeWidth="3"/>
    {Array.from({length:12},(_,i)=><rect key={i} x={i*62+2} y={i%3*8+32} width="46" height="61" rx="9" fill={['#ffd19d','#ab5f4a','#fff2c9'][i%3]}/>)}
    <path d="M0 98H720" stroke="#6f3942" strokeWidth="14"/>
    <path d="M379 0V62M625 0V62" stroke="#472641" strokeWidth="8"/>
    {[379,625].map(x=><g transform={'translate('+x+' 55)'} key={x}><path d="M-39 16Q-24 -57 0 -49Q24 -57 39 16Z" fill="#e45145"/><ellipse cy="16" rx="39" ry="7" fill="#ffdf92"/><path d="M-33 20L-73 205H73L33 20" fill="#fefcbc" opacity=".19"/></g>)}
  </>
  return <>
    <circle cx="480" cy="126" r="128" fill="#4465c1"/>
    <g fill="none" stroke="#79caff" strokeWidth="3" opacity=".66">
      <circle cx="480" cy="126" r="128"/>
      <ellipse cx="480" cy="126" rx="69" ry="128"/>
      <ellipse cx="480" cy="126" rx="128" ry="66"/>
      <path d="M352 126H608M480 0V254"/>
    </g>
    <path d="M0 184L720 79M0 198L720 93" stroke="#93ddff" strokeWidth="5" opacity=".45"/>
    <path d="M0 211H720" stroke="#f96974" strokeWidth="38"/>
    <path className="dub-ticker" d="M-100 211H830" strokeDasharray="55 17" stroke="#ffb799" strokeWidth="7"/>
    <rect x="22" y="23" width="83" height="36" rx="6" fill="#ee4050"/>
    <text x="63" y="49" fontSize="23" fontWeight="800" textAnchor="middle" fill="white">LIVE</text>
  </>
}

function Costume({set}:{set:string}){
  switch(set){
    case 'stage':return <g>
      <path d="M-54 -77L-66 -130Q0 -141 66 -130L54 -77Z" fill="#221632" stroke="#9868bd" strokeWidth="4"/>
      <path d="M-58 -103Q0 -94 58 -103L54 -79H-54Z" fill="#db3569"/>
      <ellipse cy="-77" rx="85" ry="10" fill="#17112c"/>
      <path d="M-32 61L0 77L32 61V92L0 78L-32 92Z" fill="#d62155"/>
      <circle cy="77" r="9" fill="#ff5b77"/>
    </g>
    case 'reef':return <g>
      <path d="M-74 38H-93Q-122 37 -122 4V-94" fill="none" stroke="#ffa741" strokeWidth="15" strokeLinecap="round"/>
      <path d="M-122 -98V-80" stroke="#ff5658" strokeWidth="15" strokeLinecap="round"/>
      <rect x="-87" y="-70" width="183" height="119" rx="39" fill="none" stroke="#ffbe47" strokeWidth="9"/>
      <path d="M-61 -55Q-45 -57 -20 -57H36" fill="none" stroke="#d5fffd" strokeWidth="5" strokeLinecap="round"/>
    </g>
    case 'diner':return <path d="M-52 -65L-61 -92C-100 -120 -44 -149 -27 -131Q0 -166 27 -131C64 -153 94 -105 58 -92L49 -65Z" fill="#fff5ed" stroke="#d6e0e6" strokeWidth="5"/>
    case 'palace':return <g><path d="M-53 -72L-69 -122L-31 -103L-4 -141L30 -103L66 -122L48 -72Z" fill="#ffce55" stroke="#f19843" strokeWidth="6"/><path d="M0 -88L-11 -103L0 -119L11 -103Z" fill="#dc3668"/></g>
    case 'beach':return <g><path d="M-66 -80C-48 -152 34 -146 64 -80" fill="#e64755"/><path d="M-68 -79Q8 -98 119 -83L66 -64Z" fill="#ff7566"/><path d="M-4 -105h28m-14 -14v28" stroke="white" strokeWidth="9"/></g>
    case 'airport':return <g><path d="M-63 -79L-88 -111Q-24 -159 81 -125L58 -82Z" fill="#233456"/><path d="M-63 -80Q-7 -91 102 -85Q47 -59 -63 -80" fill="#12172b"/><path d="M-16 -110L6 -103L31 -110M-66 -89L63 -94" stroke="#ffcf62" strokeWidth="6" fill="none"/></g>
    case 'news':return <g><path d="M59 -60Q-10 -160 -88 -69Q-120 -113 -68 -119Q-86 -154 -51 -137Q-20 -156 22 -142Q71 -131 59 -60" fill="#843936"/><path d="M-89 -90Q-35 -130 27 -104" fill="none" stroke="#df8253" strokeWidth="9" strokeLinecap="round"/></g>
    default:return <g><path d="M-27 -70L-51 -118" stroke="#ffcf61" strokeWidth="9"/><circle cx="-52" cy="-123" r="16" fill="#fa6379"/><circle cx="-57" cy="-129" r="6" fill="#ffccb4"/></g>
  }
}

// The visor, eyes and mouth animate independently of the torso and camera.
function Star({set,uid}:{set:string;uid:string}){
  return <g transform="translate(202 153)">
    <ellipse cx="2" cy="116" rx="116" ry="12" fill="#131128" opacity=".3"/>
    <path d="M-78 111Q-76 6 0 16Q80 13 81 111Z" fill={'url(#'+uid+'shell)'}/>
    <rect x="-32" y="70" rx="9" width="77" height="33" fill="#272d43"/>
    <path d="M-19 87h30" stroke="#79fada" strokeWidth="11" strokeLinecap="round"/><circle cx="30" cy="87" r="6" fill="#ffd66b"/>
    <g className="dub-head">
      <rect x="-120" y="-35" width="240" height="64" rx="24" fill="#323555"/>
      <rect x="-110" y="-82" width="220" height="145" rx="48" fill={'url(#'+uid+'shell)'}/>
      <rect x="-90" y="-69" width="187" height="119" rx="38" fill="#343a58"/>
      <rect x="-85" y="-62" width="178" height="105" rx="35" fill={'url(#'+uid+'face)'}/>
      <path d="M-76 -25Q-75 -53 -43 -53H48" stroke="#7392c5" opacity=".5" strokeWidth="7" fill="none" strokeLinecap="round"/>
      <g className="dub-gaze">
        <g className="dub-blink" fill="#99ffe3">
          <rect x="-28" y="-30" width="17" height="35" rx="9"/><rect x="40" y="-30" width="17" height="35" rx="9"/>
        </g>
        <rect className="dub-mouth" x="3" y="11" width="27" height="8" rx="4" fill="#99ffe3"/>
      </g>
      <Costume set={set}/>
    </g>
    {[-1,1].map(x=><g key={x} transform={'translate('+x*83+' 94)'}><rect x="-27" y="-13" width="54" height="35" rx="16" fill={'url(#'+uid+'shell)'}/><path d="M-8 9v14M8 9v14" stroke="#4d5784" strokeWidth="4"/></g>)}
  </g>
}

function Prop({prop}:{prop:string}){
  switch(prop){
    case 'clock':return <>
      <path d="M-30 36L-41 59M30 36L41 59" stroke="#29213e" strokeWidth="14" strokeLinecap="round"/>
      <g className="dub-alarm">
        <path d="M-44 -54L-23 -39M44 -54L23 -39M0 -66V-76" stroke="#762a43" strokeWidth="10"/>
        <path d="M-12 -75H12" stroke="#ffe18c" strokeWidth="8" strokeLinecap="round"/>
        <path d="M-72 -39Q-79 -99 -20 -77ZM72 -39Q79 -99 20 -77Z" fill="#ef495b"/>
        <circle cy="-5" r="60" fill="#e63f59"/>
        <circle cy="-5" r="48" fill="#fff6d8"/>
        <path d="M-41 -5H-32M32 -5H41M0 -46V-37M0 27V36" stroke="#50294a" strokeWidth="6"/>
        <path d="M-19 -19L0 -5L22 -27" fill="none" stroke="#272346" strokeWidth="7" strokeLinecap="round"/>
        <circle cy="-5" r="6" fill="#ef495b"/>
      </g>
    </>
    case 'snail':return <>
      <path d="M-60 5L-80 -43M-51 -3L-31 -58" fill="none" stroke="#a1d25c" strokeWidth="9" strokeLinecap="round"/>
      <path d="M-75 0Q-96 52 -51 63H92Q95 44 52 34L-30 12Q-37 -29 -75 0" fill="#b6e96d"/>
      <circle cx="29" cy="-4" r="56" fill="#e66d45"/>
      <path d="M39 44C-24 35 -36 -24 14 -43C57 -56 91 -5 57 19C31 36 -8 9 16 -14Q33 -28 41 -7" fill="none" stroke="#ffbc65" strokeWidth="13" strokeLinecap="round"/>
      <path d="M-75 14Q-63 24 -55 13" fill="none" stroke="#32596a" strokeWidth="5" strokeLinecap="round"/>
      {[[-80,-43],[-31,-58]].map(([x,y])=><g key={x}>
        <circle cx={x} cy={y} r="16" fill="#fff"/>
        <circle cx={x-6} cy={y} r="8" fill="#23213b"/>
      </g>)}
    </>
    case 'teapot':return <>
      <path className="dub-steam" d="M-83 -52C-100 -64 -67 -68 -82 -85M-65 -58Q-75 -68 -64 -77" opacity=".73" fill="none" stroke="#f0faff" strokeWidth="5" strokeLinecap="round"/>
      <path d="M30 -19Q94 -59 94 -7Q92 31 44 24" fill="none" stroke="#50c2ce" strokeWidth="15"/>
      <path d="M-48 -5Q-77 -12 -72 -37H-101Q-91 29 -39 31" fill="#75e2e0"/>
      <ellipse cy="5" rx="63" ry="58" fill="#5ccdd6"/>
      <path d="M-42 -34Q-28 -68 0 -64Q28 -68 42 -34Z" fill="#b2f1e1"/>
      <circle cy="-68" r="12" fill="#ffba54"/>
      <path d="M-43 -33H43M-26 58H26" stroke="#ffcb66" strokeWidth="12" strokeLinecap="round"/>
      <path d="M-39 -8Q-29 32 2 42" fill="none" stroke="#9bf1e3" strokeWidth="8" strokeLinecap="round"/>
    </>
    case 'gift':return <>
      <rect x="-62" y="-31" width="124" height="94" rx="8" fill="#ea4065"/>
      <rect x="-62" y="-35" width="124" height="19" fill="#ad285b"/>
      <path d="M0 -27V63" stroke="#ffc253" strokeWidth="26"/>
      <g className="dub-bow">
        <path d="M0 -48C-30 -116 -90 -60 0 -48C90 -60 30 -116 0 -48Z" fill="none" stroke="#ffe78b" strokeWidth="12"/>
        <rect x="-71" y="-53" width="142" height="32" rx="7" fill="#ff6180"/>
        <rect x="-13" y="-53" width="26" height="32" fill="#ffe78b"/>
      </g>
    </>
    case 'camera':return <>
      <rect x="-68" y="-56" width="33" height="18" rx="5" fill="#e84662"/>
      <path d="M-26 -46L-13 -70H42L56 -46Z" fill="#d8dfe8"/>
      <rect x="-81" y="-48" width="162" height="109" rx="15" fill="#29223b"/>
      <rect x="-81" y="-48" width="162" height="34" rx="10" fill="#d8dfe8"/>
      <rect x="-66" y="-38" width="30" height="15" rx="4" fill="#fff8b8"/>
      <circle cx="13" cy="4" r="48" fill="#627792"/>
      <circle cx="13" cy="4" r="40" fill="#101534"/>
      <circle cx="13" cy="4" r="28" fill="#375e9c"/>
      <circle cx="5" cy="-4" r="10" fill="#c7f6fa"/>
      <path className="dub-glint" d="M-52 -68L-44 -39L-14 -31L-44 -23L-52 7L-60 -23L-90 -31L-60 -39Z" fill="#fffad1" opacity=".55"/>
    </>
    case 'book':return <>
      <path d="M-87 -56L0 -40L87 -56V51L0 63L-87 51Z" fill="#c23954" stroke="#761d52" strokeWidth="7" strokeLinejoin="round"/>
      <path d="M-78 -67Q-38 -75 0 -46Q38 -75 78 -67V38Q44 34 0 53Q-44 34 -78 38Z" fill="#fff1cb"/>
      <path d="M0 -46V52" stroke="#e2b291" strokeWidth="8"/>
      <path d="M-57 -57V-4L-46 -16L-36 0V-55Z" fill="#ea4f58"/>
      <path d="M19 -27L59 -43M19 -8L59 -24M19 11L59 -5M-17 11L-61 2M-17 28L-61 19" stroke="#90667a" strokeWidth="6" strokeLinecap="round"/>
    </>
    case 'duck':return <>
      <path fill="#fba634" d="M-56 -19L-94 -24Q-89 2 -51 -5Z"/>
      <path fill="#ffd638" d="M-53 -4A41 41 0 1 1 4 -12Q51 -3 77 -29Q88 58 2 63Q-83 62 -53 -4Z"/>
      <path fill="#ffb327" d="M-20 23Q4 7 47 12Q19 70 -18 39Z"/><circle cx="-44" cy="-41" r="7" fill="#392934"/>
    </>
    case 'egg':return <><path d="M0 -89C-48 -89 -114 67 0 67S46 -89 0 -89Z" fill="#ffe8be"/><path d="M-57 -2L-30 9L-4 -5L22 13L52 -9" stroke="#cc9661" strokeWidth="6" fill="none"/><ellipse cx="-23" cy="-45" rx="8" ry="18" transform="rotate(23 -23 -45)" fill="#fff8d8"/></>
    case 'boot':return <>
      <path d="M-11 -73H64V61H-83Q-87 14 -33 15L-11 0Z" fill="#dc7237"/>
      <path d="M-84 55H65" stroke="#381e2b" strokeWidth="19"/><path d="M-15 -78H71" stroke="#ffbd64" strokeWidth="20" strokeLinecap="round"/><path d="M-15 -43L13 -37M-15 -20L13 -14M-23 4L5 10" stroke="#ffeab8" strokeWidth="8"/>
    </>
    case 'ufo':return <>
      <circle cy="-12" r="53" fill="#7ce7ef" stroke="#373658" strokeWidth="6"/><path d="M-27 -35Q-18 -47 5 -46" stroke="white" strokeWidth="9" strokeLinecap="round" fill="none"/>
      <ellipse cy="22" rx="88" ry="31" fill="#7067b0"/><ellipse cy="10" rx="88" ry="23" fill="#c6bcff"/>
      {[-57,-19,19,57].map(x=><circle key={x} cx={x} cy="32" r="8" fill="#ffe66c"/>)}
    </>
    case 'fish':return <><path d="M60 -5L99 -43L99 45L51 13M-10 -40Q-31 -84 32 -39" fill="#ec694d"/><ellipse cx="-13" rx="74" ry="49" fill="#ff9a42"/><path d="M-18 -46Q8 0 -19 47M21 -40Q48 0 21 41" stroke="white" strokeWidth="15" fill="none"/><circle cx="-50" cy="-9" r="11" fill="#331b36"/></>
    case 'cactus':return <><path d="M-57 -45V-29Q-57 -9 -25 -9H26Q55 -9 55 -55M0 -71V18" stroke="#36ab76" strokeWidth="34" strokeLinecap="round" fill="none"/><path d="M-35 16H35L26 62H-26Z" fill="#cf5839"/><path d="M-41 17H41" stroke="#ff9764" strokeWidth="18"/></>
    case 'pizza':return <><path d="M-79 -50L33 -79L14 64Z" fill="#ffcd52" transform="rotate(25)"/><g transform="rotate(25)"><path d="M-78 -50L34 -79" stroke="#d6752a" strokeWidth="26" strokeLinecap="round"/>{[[-38,-30],[3,-39],[1,1]].map(([x,y])=><circle key={x} cx={x} cy={y} r="15" fill="#ec473c"/>)}</g></>
    case 'ring':return <><circle cy="17" r="43" stroke="#ffcd4c" strokeWidth="18" fill="none"/><path d="M0 -12L-48 -59L-24 -83H24L48 -59Z" fill="#62d8ef"/><path d="M-48 -59H48M-23 -81L0 -16L22 -81" fill="none" stroke="#dafffa" strokeWidth="6"/></>
    case 'cat':return <>
      <path d="M-56 -8L-71 -82L-27 -59Q-1 -67 27 -59L71 -82L56 -8Q66 66 0 66Q-66 66 -56 -8" fill="#e69150"/>
      <ellipse cy="25" rx="28" ry="32" fill="#ffd99c"/><path d="M-43 -27L-20 -21M20 -21L43 -27M-5 -2L0 3L5 -2" stroke="#352635" strokeWidth="8" strokeLinecap="round"/>
      <path d="M-29 -2L-79 -8M-30 9L-74 17M29 -2L79 -8M30 9L74 17" stroke="#733f38" strokeWidth="4"/>
    </>
    case 'safe':return <><rect x="-64" y="-72" width="138" height="136" rx="13" fill="#363557"/><rect x="-51" y="-59" width="108" height="108" rx="7" fill="#75789d" stroke="#a9add2" strokeWidth="6"/><circle cy="-3" r="34" fill="#d4e4f5" stroke="#222840" strokeWidth="7"/><path d="M0 -3L13 -28" stroke="#252944" strokeWidth="7"/></>
    case 'bottle':return <>
      <path d="M-15 -82H14V-40Q40 -31 40 -7V59H-40V-6Q-40 -31 -15 -40Z" fill="#2c977b" stroke="#12685b" strokeWidth="6"/>
      <path d="M-14 -86H14" stroke="#e79d52" strokeWidth="17"/><path d="M-37 0H37V43H-37Z" fill="#ffecbe"/><path d="M-21 0L0 21L21 0" fill="none" stroke="#c88743" strokeWidth="4"/>
    </>
    default:return <>
      <path d="M0 4V60M-45 60H45" stroke="#2e3447" strokeWidth="14" strokeLinecap="round"/>
      <circle cy="-24" r="60" fill="#dbe0f6" stroke="#383b5c" strokeWidth="6"/>
      <g className="dub-rotor">{[0,120,240].map(a=><path key={a} transform={'rotate('+a+' 0 -24)'} d="M0 -24C-71 -100 42 -87 0 -24Z" fill="#5370b5"/>)}</g>
      <circle cy="-24" r="10" fill="#262b4f"/>
    </>
  }
}

// Keep the sketch in the same 800 × 500 coordinate space as the drawing
// board, including single-point strokes and the white eraser.
const Masterpiece=memo(function Masterpiece({drawing}:{drawing:NonNullable<DubState['drawing']>}){
  return <>
    <rect x="-163" y="-109" width="326" height="218" rx="8" fill="#893e25"/>
    <rect x="-160" y="-106" width="320" height="206" rx="5" fill="#ffca55" stroke="#ffe59e" strokeWidth="5"/>
    <path d="M-158 -104L-144 -90V90L-158 99ZM158 -104L144 -90V90L158 99Z" fill="#dd882d"/>
    <rect x="-146" y="-92" width="292" height="184" fill="#86523b"/>
    <svg x="-144" y="-90" width="288" height="180" viewBox="0 0 800 500" overflow="hidden">
      <rect width="800" height="500" fill="#fff"/>
      {drawing.map(({points,size,color},i)=>points.length===1?
        <circle key={i} cx={points[0][0]} cy={points[0][1]} r={size/2} fill={color}/>:
        <path key={i} d={outline(points)} stroke={color} fill="none"
          strokeWidth={size} strokeLinejoin="round" strokeLinecap="round"/>)}
    </svg>
    <path d="M-30 -105Q-28 -123 -12 -116L0 -132L12 -116Q28 -123 30 -105Z" fill="#ffce55"/>
    <path d="M-8 -114L0 -124L8 -114L0 -104Z" fill="#d63462"/>
    <rect x="-36" y="95" width="72" height="12" rx="3" fill="#fff5a8"/>
  </>
})

export function DubFilm({scene,speaking,subtitled=false}:{scene:DubState;speaking:boolean;subtitled?:boolean}){
  const uid=useId().replace(/:/g,'')
  const [sky,horizon,table,edge,tint]=sets[scene.set]
  const painting=scene.drawing?.length?scene.drawing:undefined
  return <svg viewBox="0 0 720 314" className={'dub-film'+(speaking?' dub-speaking':subtitled?' dub-subtitled':'')} aria-hidden="true">
    <defs>
      <clipPath id={uid+'frame'}><rect width="720" height="314"/></clipPath>
      <linearGradient id={uid+'sky'} x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor={horizon}/></linearGradient>
      <linearGradient id={uid+'shell'} x2=".7" y2="1"><stop stopColor="#ffffff"/><stop offset=".52" stopColor="#d2ddeb"/><stop offset="1" stopColor={tint}/></linearGradient>
      <linearGradient id={uid+'face'} x2=".3" y2="1"><stop stopColor="#294260"/><stop offset="1" stopColor="#101324"/></linearGradient>
      <linearGradient id={uid+'table'} x2="0" y2="1"><stop stopColor={table}/><stop offset="1" stopColor={edge}/></linearGradient>
    </defs>
    <g clipPath={'url(#'+uid+'frame)'}><g className="dub-shot">
      <rect width="720" height="314" fill={'url(#'+uid+'sky)'}/>
      <Skyline set={scene.set}/>
      <rect y="242" width="720" height="80" fill={'url(#'+uid+'table)'}/>
      <path d="M0 242H720" stroke="white" strokeOpacity=".35" strokeWidth="6"/>
      <path d="M0 300H720" stroke="#131128" strokeOpacity=".35" strokeWidth="32"/>
      <Star set={scene.set} uid={uid}/>
      <ellipse className="dub-shadow" cx={painting?530:490} cy="261" rx={painting?157:93} ry="13" fill="#121129" opacity=".36"/>
      <g transform={painting?'translate(530 153)':'translate(490 '+(scene.entrance==='float'?160:193)+')'}>
        <g className={'dub-item dub-'+scene.entrance}>
          {painting?<Masterpiece drawing={painting}/>:<Prop prop={scene.prop}/>}
        </g>
      </g>
      <path className="dub-surprise" d="M321 123L345 107M308 104L319 76M330 143H365" fill="none" stroke="#ffec9e" strokeWidth="9" strokeLinecap="round"/>
    </g></g>
  </svg>
}
