import {useState} from 'react'
import {ChevronRight,ShieldCheck} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {GameArt} from './GameArt'
import {PlanPreview,type StartPlan} from './LineupSharing'
import {games} from './games'
import {lengthOf} from './lineups'
import type {NightIdea} from './nightIdeas'
import './night-ideas.css'

// Each opening game has its own hosting suggestion. Only display the tip
// while the three games are still in this order.
const tips:Partial<Record<NightIdea['ids'][0],string>>={
  interval:'Try the timer in silence. After the first split vote, ask for one volunteer on each side to defend their choice.',
  likely:'Let the birthday guest explain a surprising vote. Leave enough space for everyone to see the forehead clues.',
  potato:'Practice tapping while someone else has the potato. Let the kids suggest an expert for Bank It.',
  readroom:'Keep the first answers private. Save the debate for the most divisive ranking, then finish with yes-or-no questions over dessert.',
  mood:'Use two phones. Guess each other’s reactions without hints, then compare your matching words.',
  recall:'Start with the memory challenge. Talk through the mirrors together, then keep your auction limits secret.',
  atlas:'Send the live room link in your group chat. Keep sketches private until the reveal. Each phone can show the final captions.',
  shelf:'Mute game sounds on each phone. Study different parts of the shelf, then see if you can finish Star Chart in complete silence.',
}

function duration({ids,pair}:NightIdea,size:number){
  const min=Math.max(...ids.map(id=>games[id].min))
  const count=size||(pair?2:0)
  if(count)return lengthOf(ids,count)+' min for '+count+' players'
  // Turn lengths change with the group size and number of laps.
  const times=Array.from({length:13-min},(_,i)=>lengthOf(ids,min+i))
  const lo=Math.min(...times),hi=Math.max(...times)
  return (lo===hi?lo:lo+'–'+hi)+' min'
}

export default function NightIdeas({choices,size,family,busy,launch,close}:StartPlan&{
  choices:NightIdea[];size:number;close:()=>void
}){
  const [selected,pick]=useState<NightIdea>()
  const single=choices.length===1
  const plan=single?choices[0]:selected
  const players=size||(plan?.pair?2:0)
  return <>
    {!single&&<Modal pinned className="night-ideas" close={close}>
      <ModalTitle>Game night ideas</ModalTitle>
      <p>Pick a lineup to review, save or share.</p>
      <div className="idea-list">{choices.map(idea=>
        <button key={idea.title} aria-haspopup="dialog" onClick={()=>pick(idea)}>
          <GameArt id={idea.ids[0]} size="thumb"/>
          <span><b>{idea.title}{idea.family&&<ShieldCheck aria-label="Family mode"/>}</b>
            <small>{!size&&!idea.pair&&Math.max(...idea.ids.map(id=>games[id].min))+'–12 players · '}{duration(idea,size)}</small>
          </span>
          <ChevronRight/>
        </button>
      )}</div>
    </Modal>}
    {plan&&<PlanPreview initial={plan.ids} title={plan.title} family={family||!!plan.family} players={players}
      guide={{idea:plan,tip:'About '+duration(plan,size)+'. '+(tips[plan.ids[0]]??'')}}
      busy={busy} launch={launch} close={()=>single?close():pick(undefined)}/>}
  </>
}
