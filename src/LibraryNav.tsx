import {
  AudioLines,Bookmark,Boxes,Brain,Clock3,Compass,EyeOff,Gamepad2,Grid2X2,
  Handshake,Lightbulb,MessageCircle,Palette,ScanSearch,Snowflake,Sparkles,Target,
  Type,VenetianMask,Zap,type LucideIcon,
} from 'lucide-react'
import {Picker} from './Picker'
import {holidayTopic,inHolidaySeason} from './season'

type Destination=[string,LucideIcon]
const categories:Destination[]=[
  ['Quick play',Zap],['Social',MessageCircle],['Trivia',Brain],['Guessing',ScanSearch],
  ['Creative',Palette],['Bluffing',VenetianMask],['Teamwork',Handshake],['Words',Type],
  ['Music',AudioLines],['Skill',Target],
]
type Props={
  tag:string
  select:(name:string)=>void
  count:(name:string)=>number
  savedOrders?:number
  hasPlayed:boolean
  hasHidden:boolean
  family?:boolean
}
export default function LibraryNav({tag,select,count,savedOrders=0,hasPlayed,hasHidden,family}:Props){
  const browse:Destination[]=[['Discover',Compass],['All games',Grid2X2],['Saved',Bookmark]]
  if(hasPlayed)browse.push(['Recently played',Clock3])
  browse.push(['New games',Sparkles])
  if((inHolidaySeason()||tag===holidayTopic)&&(!family||count(holidayTopic)))browse.push([holidayTopic,Snowflake])
  const other:Destination[]=family?[]:[['Custom packs',Boxes]]
  if(hasPlayed)other.push(['Unplayed',Lightbulb])
  if(hasHidden)other.push(['Hidden',EyeOff])
  const menu=[...categories,...browse.slice(3),...other]
  const activeMenu=menu.some(([item])=>item===tag)
  const caption=tag===holidayTopic?'Holidays':tag==='Recently played'?'Recent':tag==='Custom packs'?'Packs':tag
  function link([name,Icon]:Destination){
    const n=count(name)
    const extra=name==='Saved'?savedOrders:0
    return <button type="button" key={name} className={n||name===tag||name==='Saved'?undefined:'none-here'} onClick={()=>select(name)}
      aria-label={name} aria-description={name!=='Discover'?n+(n===1?' game':' games')+(extra?', '+extra+(extra===1?' lineup':' lineups'):''):undefined} aria-pressed={name===tag}>
      <Icon/><span>{name}</span>{name!=='Discover'&&<small>{n+extra}</small>}
    </button>
  }
  return <aside className="catalog-nav" aria-label="Game library">
    <div className="nav-main">{browse.map(link)}</div>
    <div className="nav-categories">
      <h2>Categories</h2>
      {categories.map(link)}
    </div>
    {!!other.length&&<div className="nav-extra">{other.map(link)}</div>}
    <Picker className={'nav-more'+(activeMenu?' active':'')} label="Game category"
      value={tag} caption={activeMenu?caption:'Categories'} icon={<Gamepad2/>} onChange={select}
      options={menu.map(([name])=>({value:name,label:name}))}/>
  </aside>
}
