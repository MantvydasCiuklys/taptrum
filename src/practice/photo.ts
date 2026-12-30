import type {Example} from './model'

// A miniature set of landscape prints. No camera or file picker in practice.
function postcard(sky:string,glow:string,ridge:string,sun:number,details:string){
  const scene=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${glow}"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#sky)"/>
    <circle cx="${sun}" cy="101" r="52" fill="#fff5c3"/>
    <circle cx="${sun}" cy="101" r="66" stroke="#fff5c3" fill="none" stroke-opacity=".33"/>
    <path d="M0 204L61 148 110 190 185 108 273 195 340 145 400 182V300H0" fill="${ridge}"/>
    <path d="M146 151L185 108 225 148 191 136 178 143 174 134Z" fill="#fff" opacity=".8"/>
    <path d="M0 157Q170 252 400 191V300H0" fill="#15243c" opacity=".74"/>
    <path d="M0 255Q200 207 400 243V300H0" fill="#101629"/>
    ${details}
  </svg>`
  return 'data:image/svg+xml,'+encodeURIComponent(scene)
}

const samples=[
  postcard('#593896','#ff9764','#9d5483',90,'<path fill="#101629" d="M251 248v-51h-14l47-45v-20h12v10l44 55h-14v51"/><path fill="#ffd288" d="M278 200h19v23h-19z"/>'),
  postcard('#2263af','#a6f2ec','#479eae',287,'<path fill="#101629" d="M69 260V112L30 244H110L69 112V260M160 246V173L135 237H185L160 173V246"/>'),
  postcard('#ff706c','#ffda7d','#bc6148',219,'<path fill="#101629" d="M0 270L86 211 135 257 216 300H0"/><path stroke="#102039" stroke-width="4" fill="none" d="M65 70q12-1 22 9 10-13 22-13M103 101q11-1 17 9 8-11 16-10"/>'),
]
const friends=['/scenes/reef.webp','/scenes/plaza.webp','/scenes/cosmos.webp']

export const photo:Example={
  start:{prompt:'A view from a dream',stage:'write',photo:{samples,entries:[]}},
  guide:room=>room.phase==='reveal'?'Names appear after the vote. Each vote earns the photographer 100 points.':
    room.stage==='write'?'Choose a sample. Try Cover to hide a detail before sharing.':
    'Tap a photo to see it full size. Pick a favorite other than your own.',
  move:(room,move)=>{
    if(move.type!=='answer')return
    const {value}=move
    if(room.stage==='write'){
      if(typeof value!=='string'||(value!=='pass'&&!samples.includes(value)&&!value.startsWith('data:image/jpeg;base64,')))return
      const entries=friends.map(src=>({src}))
      const mine=value==='pass'?undefined:1
      if(mine!==undefined)entries.splice(mine,0,{src:value})
      return {patch:{stage:'vote',photo:{entries,mine}}}
    }
    const {entries,mine}=room.photo!
    if(value!=='pass'&&(typeof value!=='number'||value===mine||!entries[value]))return
    const authors=mine===undefined?['maya','finn','jo']:['maya','you','finn','jo']
    const votes=mine===undefined?[2,1,0]:[1,2,0,0]
    if(typeof value==='number')votes[value]++
    return {gain:mine===undefined?0:100*votes[mine],patch:{
      phase:'reveal',answer:value,photo:{mine,entries:entries.map((entry,i)=>({...entry,author:authors[i],votes:votes[i]}))}
    }}
  },
}
