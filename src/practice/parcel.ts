import type {ParcelCase} from '../protocol'
import type {Example} from './model'

const players=['You','Maya','Finn','Jo','Alex'].map((name,i)=>({
  id:name.toLowerCase(),name,avatar:[8,2,6,9,5][i],score:0,connected:true,answered:false,gain:0,
}))
const crew=players.map(p=>p.id)
const setup:ParcelCase={
  crew,count:1,items:['Space helmet','Prize pumpkin','Golden bathtub'],missing:[0,1],
  perks:['lookout','headcount','witnesses'],
  file:{role:'inspector',stealing:false,clues:[
    {lane:0,seen:['maya','finn'],auto:false,count:3},
    {lane:1,seen:['finn','jo'],auto:false,lookout:{id:'alex',lane:0}},
  ]},
}
const last:Record<string,number>={maya:0,finn:2,jo:1,alex:0}

export const parcel:Example={
  start:{players,stage:'deliver',parcel:setup},
  guide:r=>r.phase==='reveal'?'Finn took all three missing routes. Check the log to see who else was there.':
    r.stage==='accuse'?'Who appeared in both of your first two clues? Find them and lock your vote.':
    'Check your clues. Choose a route to spot someone elsewhere, count travelers or see two companions.',
  move:(r,m)=>{
    if(m.type!=='answer')return
    if(r.stage==='deliver'&&typeof m.value==='number'){
      const lane=m.value
      const clue={lane,seen:Object.keys(last).filter(id=>last[id]===lane),auto:false,
        lookout:lane===0?{id:'jo',lane:1}:undefined,count:lane===1?2:undefined}
      return {patch:{stage:'accuse',parcel:{...setup,perks:undefined,missing:[0,1,2],
        file:{...setup.file!,clues:[...setup.file!.clues,clue]}}}}
    }
    if(r.stage!=='accuse'||typeof m.value!=='string')return
    const votes:Record<string,number>={you:0,finn:2,maya:2,jo:0,alex:0}
    votes[m.value]++
    const leaders=crew.filter(id=>votes[id]===Math.max(...Object.values(votes)))
    const caught=m.value==='finn'
    const lanes:Record<string,number>[]=[
      {you:0,maya:0,finn:0,jo:2,alex:1},{you:1,maya:2,finn:1,jo:1,alex:2},
      {...last,you:r.parcel!.file!.clues[2].lane},
    ]
    const log=lanes.map(values=>({lanes:values,rogue:'finn',auto:[]}))
    return {gain:caught?750:0,patch:{phase:'reveal',answer:m.value,parcel:{
      ...r.parcel!,file:undefined,result:{rogues:['finn'],inspector:'you',votes,leaders,caught,log},
    }}}
  },
}
