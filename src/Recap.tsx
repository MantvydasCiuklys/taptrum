import {awards,times} from './awardText'
import {games} from './games'
import type {RecapOptions} from './Album'
import Avatar from './Avatar'
import Poster,{png,printFrame} from './play/Poster'
import {wrap} from './play/posterText'
import type {Room} from './protocol'
import './recap.css'

const people=(room:Room,ids:string[])=>ids.flatMap(id=>room.players.find(p=>p.id===id)??[])

export function Recap({room}:{room:Room}){
  const {awards:given=[],lines=[],played}=room.night
  if(!given.length&&!lines.length&&played<2)return null
  return <>
    {given.length>0&&<><h3>Awards</h3>
      <ul className="night-awards">{given.map(({kind,ids,count})=>{
        const [title,Icon,detail]=awards[kind]
        return <li key={kind}><Icon aria-hidden="true"/>
          <div><span>{title}</span>
            <strong>{people(room,ids).map(p=><span className="award-name" key={p.id}><Avatar index={p.avatar} size={24}/>{p.name}</span>)}</strong>
            <small>{detail(count)}</small></div>
        </li>
      })}</ul></>}
    {lines.length>0&&<><h3>Best lines</h3>
      <ul className="night-lines">{lines.map(line=><li key={line.by+line.text}>
        <p>{line.prompt}</p>
        <q>{line.text}</q>
        <small>{people(room,[line.by])[0]?.name} · {games[line.game].title} · {line.votes} votes</small>
      </li>)}</ul></>}
    {played>1&&<Poster label="Save recap" name="Taptrum-Game-Night" describe="Game night recap"
      recap={{lines:!room.family&&lines.length>0}} create={options=>drawRecap(room,options)}/>}
  </>
}

// The private copy uses consistent player numbers for both standings and
// awards. Only built-in game titles are included without an explicit choice.
async function drawRecap(room:Room,options?:RecapOptions){
  const {awards:given=[],lines=[],wins,played}=room.night
  const players=room.players.filter(p=>!p.left)
  const labels=new Map(players.map((p,i)=>[p.id,options?.names?p.name:'Player '+(i+1)]))
  const playerName=(id:string)=>labels.get(id)??'Player'
  const board=players.filter(p=>wins[p.id]>0).sort((a,b)=>wins[b.id]-wins[a.id])
  // Everyone with a win is on it, side by side when there are many.
  const columns=board.length>5?2:1
  const quotes=options?.lines&&!room.family?lines.slice(0,3):[]
  const titles=room.night.games.slice().reverse().map(entry=>games[entry.game].title)
  const counts=new Map<string,number>()
  for(const title of titles)counts.set(title,(counts.get(title)??0)+1)
  const list=Array.from(counts,([title,n])=>n>1?title+' ×'+n:title).join(' · ')
  const probe=document.createElement('canvas').getContext('2d')!
  // Naming the text also loads letters such as ė, which come in a separate file.
  const letters=JSON.stringify([list,quotes,Array.from(labels.values())])
  await Promise.all(['800 96px Manrope','700 44px Manrope','600 30px Inter'].map(font=>document.fonts.load(font,letters)))
  probe.font='700 44px Manrope, sans-serif'
  const wrapped=quotes.map(line=>wrap(probe,('“'+line.text+'”').split(' '),1240))
  probe.font='600 30px Inter, sans-serif'
  const gameRows=list?wrap(probe,list.split(' '),1240):[]
  const gameHeight=gameRows.length?gameRows.length*42+96:0
  probe.font='500 30px Inter, sans-serif'
  const prompts=quotes.map(line=>wrap(probe,line.prompt.split(' '),1240))
  const gap=70
  const boardHeight=board.length?Math.ceil(board.length/columns)*82+gap:0
  const awardHeight=given.length?Math.ceil(given.length/2)*172+gap:0
  const quoteHeight=quotes.reduce((sum,_,i)=>sum+wrapped[i].length*56+prompts[i].length*42+104,0)
  const leaders=board.filter(p=>wins[p.id]===wins[board[0].id])
  const title=leaders.length===1?playerName(leaders[0].id)+' wins the night':leaders.length?'A shared crown':'What a night'
  // After midnight it’s still the same night out.
  const evening=new Date(Date.now()-6*3600_000)
  const ctx=await printFrame(290+gameHeight+boardHeight+awardHeight+quoteHeight+170,'Game night',title,
    played+' games · '+evening.toLocaleDateString('en',{day:'numeric',month:'short',year:'numeric'}))
  const text=(value:string,x:number,y:number,font:string,color:string,width?:number)=>{
    ctx.font=font
    ctx.fillStyle=color
    ctx.letterSpacing='-1px'
    ctx.fillText(value,x,y,width)
  }
  const panel=(x:number,y:number,width:number,height:number)=>{
    ctx.fillStyle='#1c1c21'
    ctx.beginPath()
    ctx.roundRect(x,y,width,height,22)
    ctx.fill()
  }
  if(gameRows.length){
    text(played>titles.length?'Last '+titles.length+' games':'What we played',56,289,'600 28px Inter, sans-serif','#d2ff54')
    gameRows.forEach((row,i)=>text(row,56,336+i*42,'600 30px Inter, sans-serif','#c9c9d3',1328))
  }
  let y=290+gameHeight
  const wide=columns===2?656:1328
  board.forEach((player,i)=>{
    const n=wins[player.id]
    const first=n===wins[board[0].id]
    const x=i%columns?728:56,top=y+Math.floor(i/columns)*82
    panel(x,top,wide,70)
    text(playerName(player.id),x+28,top+47,'700 36px Manrope, sans-serif',first?'#d2ff54':'#fafafd',wide-228)
    ctx.textAlign='right'
    text(times(n,'win','wins'),x+wide-28,top+46,'600 30px Inter, sans-serif',first?'#d2ff54':'#c9c9d3')
    ctx.textAlign='left'
  })
  y+=boardHeight
  given.forEach(({kind,ids,count},i)=>{
    const [name,,detail]=awards[kind]
    const x=i%2?728:56,top=y+Math.floor(i/2)*172
    panel(x,top,656,156)
    text(name,x+28,top+46,'600 28px Inter, sans-serif','#d2ff54')
    text(ids.map(playerName).join(' & '),x+28,top+94,'700 40px Manrope, sans-serif','#fafafd',600)
    text(detail(count),x+28,top+132,'500 26px Inter, sans-serif','#a9a9b4',600)
  })
  y+=awardHeight
  quotes.forEach((line,i)=>{
    for(const row of prompts[i]){y+=42;text(row,56,y,'500 30px Inter, sans-serif','#a9a9b4')}
    y+=10
    for(const row of wrapped[i]){y+=56;text(row,56,y,'700 44px Manrope, sans-serif','#fafafd')}
    y+=42
    text(playerName(line.by)+' · '+games[line.game].title,56,y,'600 28px Inter, sans-serif','#d2ff54')
    y+=52
  })
  return png(ctx.canvas)
}
