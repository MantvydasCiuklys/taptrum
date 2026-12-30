import type {Room} from '../protocol'
import {rankFocus,rankResult,rankRecap} from '../../shared/rank.mjs'
import {combineMatches,matchPoints} from '../../shared/sync.mjs'
import {swappedSeats,tableMet} from '../../shared/table.mjs'
import {clueKey} from '../../shared/clues.mjs'
import {echoClue} from '../../shared/echo.mjs'
import type {Examples,Frame} from './model'

// Keep intermediate ballots and undo snapshots local to each rehearsal.
type Matches=NonNullable<Room['matches']>
const previousMatches=new WeakMap<Matches,Matches>()
const playoffRounds=new WeakMap<string[],{choices:string[];playoff:NonNullable<Room['playoff']>}>()

function poll(answer:string|number, votes:Record<string,string|number>):Frame {
  const answers={...votes,you:answer}
  const counts=new Map<string|number,number>()
  for(const pick of Object.values(answers)) counts.set(pick,(counts.get(pick)??0)+1)
  const won=counts.get(answer)===Math.max(...counts.values())
  return {patch:{phase:'reveal',answer,answers},gain:won?500:0}
}

// Match the live spelling rules without importing the server or its decks.
function syncKey(value:string) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
    .replace(/^[^\p{L}\p{N}]*(?:a|an|the)[^\p{L}\p{N}]+(?=[\p{L}\p{N}])/u,'')
    .replace(/[^\p{L}\p{N}]/gu,'')
}

export const social:Examples={
  echo:{
    start:{stage:'write',word:'Lighthouse',echo:{guessers:['finn'],clues:[],lost:0}},
    guide:r=>{
      if(r.echo?.guessers.includes('you'))return r.phase==='reveal'?
        'Maya and Jo both wrote “Rain”. Finn’s unique clue made it through.':
        'Two clues vanished. Think of something you carry when the sky turns gray.'
      if(r.phase==='reveal')return r.echo?.echoed?'Your matching clues vanished. Finn solved it with just one clue.':
        'Your clue survived and Finn got it. That earns you 200 points.'
      if(r.stage==='write')return 'Finn is guessing. Help with one word that nobody else will think of.'
      return r.echo?.echoed?'Someone wrote that too! Finn sees only the surviving clue.':'No match! Finn sees all three clues.'
    },
    alternative:r=>r.stage==='write'?'Try guessing instead':undefined,
    advance:r=>r.stage==='solve'&&r.echo?.guessers.includes('finn')?'See Finn’s guess':undefined,
    move:(r,m):Frame|undefined=>{
      if(r.phase!=='play')return
      if(r.echo?.guessers.includes('you')){
        if(m.type!=='answer'||typeof m.value!=='string')return
        const hit=clueKey(m.value)==='umbrella'
        return {patch:{phase:'reveal',answer:m.value,answers:{you:m.value},word:'Umbrella',echo:{
          ...r.echo,solved:hit?['you']:[],clues:[{text:'Canopy',by:'finn'}],echoes:[{text:'Rain',by:['maya','jo']}],
        }},gain:hit?300:0}
      }
      const written=[{text:'Beam',by:'maya'},{text:'Coast',by:'jo'}]
      const authors=new Map(written.map(({text,by})=>[text,by]))
      if(r.stage==='write'){
        if(m.type==='continue')return {patch:{stage:'solve',word:undefined,
          echo:{guessers:['you'],clues:[{text:'Canopy'}],lost:2}}}
        if(m.type!=='answer')return
        const {text}=echoClue(m.value,r.word!)
        if(!text)return
        const twin=written.find(clue=>clueKey(clue.text)===clueKey(text))
        const clues=twin?written.filter(clue=>clue!==twin):[...written,{text,by:'you'}]
        const echoes=twin?[{text:twin.text,by:[twin.by,'you']}]:[]
        return {patch:{stage:'solve',echo:{
          guessers:['finn'],clues:clues.map(clue=>({text:clue.text})),lost:echoes.length*2,echoes,echoed:!!twin,
        }}}
      }
      if(m.type!=='continue'||!r.echo)return
      return {patch:{phase:'reveal',answers:{finn:'Lighthouse'},echo:{
        ...r.echo,solved:['finn'],clues:r.echo.clues.map(({text})=>({text,by:authors.get(text)??'you'})),
      }},gain:r.echo.echoed?0:200}
    },
  },
  cross:{
    start:{stage:'pick',round:9,total:14,cross:{
      sides:[['you','finn'],['maya','jo']],speaker:'you',judge:'maya',team:0,
      letters:['A','B','C'],categories:['Animals','Food','Places'],board:[0,0,-1,1,1,0,0,1,1],
    }},
    guide:r=>r.phase==='reveal'?r.cross?.line?'That completes a line. In live play, teams take turns speaking and judging.':
      'Passing leaves the square open for the next team. Try again to finish a line.':
      r.stage==='pick'?'You’re up. Tap the open square at Animals and C to complete the top row.':
      'Say an animal starting with C, like cat. Maya will check your word.',
    advance:r=>r.stage==='judge'?'Maya accepts':undefined,
    move(r,m):Frame|undefined{
      const game=r.cross!
      if(r.stage==='pick'&&m.type==='cross'){
        if(m.op==='pick'&&m.slot===2)return {patch:{stage:'judge',cross:{...game,slot:2}}}
        if(m.op==='pass')return {patch:{phase:'reveal',cross:{...game,winner:-1}}}
      }
      if(r.stage==='judge'&&m.type==='continue')return {patch:{phase:'reveal',cross:{
        ...game,board:game.board.map((v,i)=>i===2?0:v),winner:0,line:[0,1,2],
        last:{team:0,slot:2,accepted:true},
      }}}
    },
  },
  rank:{
    start:{stage:'rank',category:'What if?',prompt:'What would make the best gift for a visitor from the moon?',
      review:{items:['guitar','plant','pizza','camera']}},
    guide:r=>r.phase==='reveal'?'The arrows show how the room’s ranking moved after the debate.':
      r.stage==='rank'?'Pick your favorite gift first, then tap the rest in order.':
      'Imagine hearing a good case for a different gift. Keep your order or try a new one.',
    move(r,m):Frame|undefined{
      if(m.type!=='answer'||typeof m.value!=='string'||[...m.value].sort().join('')!=='0123')return
      const base=[r.review!.previous??m.value,'1032','0312','2031']
      const previous=base[0]
      const items=r.review!.items
      const review={items,previous,...rankFocus(base)}
      if(r.stage==='rank')return {patch:{stage:'revise',review}}
      const tally=rankResult(items,base,[m.value,'1302','1032','2031'])
      return {patch:{phase:'reveal',answer:m.value,review:{...review,...tally},recap:rankRecap(undefined,tally)}}
    },
  },
  tales:{
    start:{stage:'tell',prompt:'',tale:{speaker:'you',lie:1,ideas:['Childhood ambitions','A favorite meal','Your first big adventure']}},
    guide:r=>{
      if(r.tale?.passed)return 'Anyone can pass a turn. No points change hands.'
      if(r.tale?.speaker==='maya')return r.phase==='reveal'?
        'Maya ran a relay, never a marathon. Each correct vote earns 500 points.':
        'Maya says “1. I ran a marathon. 2. I can juggle. 3. I’m a twin.”'
      if(r.phase==='reveal')return 'Finn caught the lie. You fooled Maya and Jo for 1,000 points.'
      return r.stage==='tell'?'Say three numbered statements aloud, then open voting.':
        'Maya, Finn and Jo are voting for the statement they think you made up.'
    },
    alternative:r=>r.tale?.speaker==='you'&&r.stage==='tell'?'Try guessing instead':undefined,
    advance:r=>r.tale?.speaker==='maya'?r.stage==='tell'?'Vote on Maya’s story':undefined:'Show votes',
    move:(r,m):Frame|undefined=>{
      const tale=r.tale!
      if(tale.speaker==='maya'){
        if(r.stage==='tell'&&m.type==='continue')return {patch:{stage:'vote'}}
        if(r.stage==='vote'&&m.type==='answer'&&typeof m.value==='number'){
          return {gain:m.value===0?500:0,patch:{
            phase:'reveal',answer:m.value,tale:{speaker:'maya',lie:0},answers:{you:m.value,jo:0,finn:2},
          }}
        }
        return
      }
      const lie=tale.lie!
      if(r.stage==='tell'){
        if(m.type==='continue')return {patch:{tale:{speaker:'maya'}}}
        if(m.type==='taleLie')return {patch:{tale:{...tale,lie:m.value}}}
        if(m.type==='answer')return m.value===-1?{patch:{phase:'reveal',tale:{speaker:tale.speaker,passed:true},answers:{}}}:
          {patch:{stage:'vote',tale:{lie,speaker:tale.speaker}}}
      }
      if(r.stage==='vote'&&m.type==='continue')return {gain:1000,patch:{
        phase:'reveal',answers:{finn:lie,maya:(lie+1)%3,jo:(lie+2)%3},
      }}
    },
  },
  buzzer:{
    start:{prompt:'Open Floor',buzzer:{number:1,state:'open',entries:[],revision:1}},
    guide:r=>r.phase==='reveal'?'One point for you. In a live room the host can ask as many questions as they like.':
      r.buzzer?.entries.length?'You buzzed first! Say your answer out loud, then let the host mark it correct.':
      'Imagine the host asks “How many sides does a triangle have?” Buzz in to answer.',
    advance:r=>r.phase==='play'&&r.buzzer?.entries.length?'Mark correct':undefined,
    move:(r,m)=>{
      if(r.phase!=='play'||!r.buzzer)return
      if(m.type==='buzz'&&m.op==='buzz')return {patch:{buzzer:{...r.buzzer,entries:[{id:'you'},{id:'maya'},{id:'jo'}]}}}
      if(m.type==='continue')return {gain:1,patch:{phase:'reveal',buzzer:{...r.buzzer,
        state:'closed',entries:[{id:'you',result:'correct'},{id:'maya'},{id:'jo'}]}}}
    },
  },
  plot:{
    start:{prompt:'Plot Twist',round:1,total:2,plot:{
      chapters:[{id:'maya',pictures:['lighthouse','fox']}],next:'you',
      options:['key','boat','rainbow'],votes:0,
    }},
    guide:r=>r.phase==='reveal'?'Finish with one line about the shooting star. You can save your illustrated story below.':
      r.round===1?'Maya has just spotted a fox at the lighthouse. Vote on a twist for your own chapter.':
      'Work the new picture into your ending, then tap “Finish story”.',
    move:(r,m)=>{
      if(r.phase!=='play'||m.type!=='story'||!r.plot)return
      const {chapters,options}=r.plot
      if(r.round===1&&m.index!=null)return {patch:{round:2,plot:{
        chapters:[...chapters,{id:'you',pictures:[options[m.index]]}],options:['comet','camera','balloon'],votes:1,
        cue:['Open the locked door at the lighthouse.','Give the fox a ride to shore.','What’s at the other end?'][m.index],
      }}}
      if(r.round===2)return {patch:{phase:'reveal',plot:{chapters,options:[],votes:1,credits:'comet',ending:'Ten years later…'}}}
    },
  },
  setlist:{
    start:{prompt:'On Repeat',setlist:{
      cues:['A color in the title','A tune for a road trip'],revision:0,passed:false,
      tracks:[],total:0,voices:[],
    }},
    guide:r=>r.phase==='reveal'?'You and Maya added two songs. Keep going until the timer runs out in a live game.':
      !r.setlist?.mic?'Tap a cue you can think of a song for. There’s no recording.':
      r.setlist.mic.id==='you'?'Name a song or hum it out loud, then let Maya recognize it below.':
      'Maya is humming a familiar song. Pretend you recognize it and tap “I know it”.',
    advance:r=>r.phase==='play'&&r.setlist?.mic?.id==='you'?'Maya knows it':undefined,
    move:(r,m)=>{
      if(r.phase!=='play'||!r.setlist)return
      const state=r.setlist
      const revision=state.revision+1
      const {mic}=state
      const cues=state.cues.slice()
      const offer=(id:string,index:number)=>({id,index,until:Date.now()+15000})
      if(!mic&&m.type==='song'&&m.op==='take'&&m.index!==undefined){
        return {patch:{setlist:{...state,revision,mic:offer('you',m.index)}}}
      }
      if(!mic)return
      if(m.type==='song'&&m.op==='pass'&&!state.passed&&mic.id==='you'){
        cues[mic.index]='A song to start a party'
        return {patch:{setlist:{...state,revision,passed:true,cues,mic:undefined}}}
      }
      const lead=mic.id==='you'
      if(lead?m.type!=='continue':m.type!=='song'||m.op!=='know')return
      const tracks=[...state.tracks,{cue:cues[mic.index],lead:mic.id,listener:lead?'maya':'you'}]
      cues[mic.index]='A song about the weather'
      return {patch:{phase:lead?'play':'reveal',setlist:{...state,cues,revision,tracks,total:tracks.length,
        voices:[...state.voices,mic.id],mic:lead?offer('maya',1-mic.index):undefined}}}
    },
  },
  mosaic:{
    start:{columns:6,prompt:'Port Aurora',mosaic:{
      scene:'harbor',placed:{maya:8,finn:6,jo:8},
      tiles:Array.from({length:24},(_,i)=>i===8?16:i===16?8:i),
    }},
    guide(room){return room.phase==='reveal'?'Complete! A live puzzle stays open for anyone to join until the picture is finished.':
      'Two pieces are left. Tap one loose piece, then the other to swap them.'},
    move(room,move){
      if(move.type!=='swap')return
      const board=room.mosaic!
      return {patch:{phase:'reveal',mosaic:{
        ...board,tiles:board.tiles.map((_,i)=>i),placed:{...board.placed,you:2},
      }},ack:{correct:true}}
    },
  },
  vault:{
    start:{stage:'guess',category:'Travel',vault:{bank:500,pot:500,eligible:[]},
      prompt:'Which city has a district called Montmartre?',choices:['Rome','Paris','Madrid','Vienna']},
    guide(room){
      return room.phase==='reveal'?'The group went with your pick. In a full game, the most votes decide whose answer counts.':
        room.stage==='guess'?'Start with 500 in the pot. Make a secret guess before the group decides who to back.':
        'Maya knows France. Back a player, then bank or risk the 500.'
    },
    move(room,move){
      if(move.type!=='answer')return
      if(room.stage==='guess')return {patch:{stage:'back',vault:{
        ...room.vault!,guess:Number(move.value),eligible:['you','maya','finn','jo'],
      }}}
      const guesses:Record<string,number>={you:room.vault!.guess!,maya:1,finn:2,jo:3}
      const selected=String(move.value)
      const won=guesses[selected]===1
      const banked=!!move.bank
      const stake=banked?500:1000
      return {patch:{
        answer:selected,answers:{you:selected,maya:'maya',finn:selected,jo:'jo'},phase:'reveal',
        correct:1,fact:'The white dome of Sacré-Cœur crowns the hill of Montmartre in northern Paris.',
        vault:{...room.vault!,banked,guesses,ballots:{you:banked,maya:true,finn:banked,jo:false},
          won,stake,selected,banking:banked,previousPot:500,pot:0,bank:500+(won?stake+500:banked?500:0)},
      }}
    },
  },
  table:{
    start:{table:{
      seats:['you','maya','finn','jo'],swaps:[],
      goal:{allies:['you','jo'],pair:['you','finn'],together:true,met:false},
      incoming:[{id:1,from:'maya',to:'you'}],
    }},
    guide(room){
      if(room.phase==='reveal')return room.table?.goal?.met?'That swap put you next to Finn. Both sides can win in the same round.':'Finn is still across the table. Try swapping with Maya next time.'
      return room.table?.incoming?.length?'Maya wants to swap. Accept to lock both seats or choose another guest.':'Tap a guest and check your goal before offering a swap. In practice, they’ll accept.'
    },
    move(room,move){
      if(move.type!=='table')return
      const table=room.table!
      if(move.op==='decline'||move.op==='cancel')return {patch:{table:{...table,incoming:[],outgoing:undefined}}}
      const other=move.op==='accept'?'maya':move.op==='offer'?move.to:undefined
      const seats=other?swappedSeats(table.seats,'you',other):table.seats
      const met=tableMet(seats,table.goal!)
      const goal={...table.goal!,met}
      return {gain:met?1000:0,patch:{
        phase:'reveal',table:{seats,swaps:other?[['you',other]]:[],goal,goals:[
          goal,{allies:['maya','finn'],pair:['maya','jo'],together:true,met},
        ]},
      }}
    },
  },
  likely:{
    start:{prompt:'Who’s most likely to bring a label maker on vacation?'},
    guide:room=>{
      if(room.phase!=='reveal')return 'Maya sorts her socks by color. Guess who the group will pick.'
      if(room.answer==='finn')return 'You made it a tie. Both Maya and Finn voters score 500.'
      return room.answer==='maya'?'You picked the favorite! Everyone who voted for Maya gets 500.'
        :'Maya got the most votes. Her voters each earn 500.'
    },
    move(room,move){
      if(move.type!=='answer'||!room.players.some(p=>p.id===move.value))return
      return poll(move.value,{maya:'finn',finn:'maya',jo:'maya'})
    },
  },

  dilemma:{
    start:{
      prompt:'Would you rather…',debate:true,
      choices:['Undo a bad haircut','Skip awkward small talk'],
    },
    guide:room=>room.phase!=='reveal'?room.split?'Finn says you can wear a hat for a bad haircut. Keep your pick or switch.':'Pick a perk. Debate mode gives you a second vote if the room splits.'
      :room.answer===0?'Two votes each! Both sides score 500 in a tie.'
      :'Three of you skipped small talk. Everyone on that side gets 500.',
    move(room,move){
      if(move.type!=='answer'||(move.value!==0&&move.value!==1))return
      if(!room.split)return {patch:{stage:'debate',split:{totals:move.value?[1,3]:[2,2],side:move.value}}}
      const result=poll(move.value,{maya:1,finn:0,jo:1})
      result.patch.split={...room.split,switches:Number(room.split.side!==move.value)}
      return result
    },
  },

  readroom:{
    start:{stage:'raise',prompt:'Have you ever signed a birthday card without reading it?'},
    guide:room=>{
      if(room.stage==='raise')return 'Answer yes or no. The group only sees the total.'
      if(room.phase!=='reveal')return 'All four of you answered. Guess the yes count, including yourself.'
      const gap=Math.abs(Number(room.answer)-room.correct!)
      return gap===0?'Exactly right! A perfect prediction earns 1,000.'
        :gap===1?'Just one away! That still earns 500.'
        :'An exact guess earns 1,000. Come within one to earn 500.'
    },
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='number')return
      const answer=move.value
      if(room.stage==='raise'){
        if(answer!==0&&answer!==1)return
        // Two simulated yeses. Keep only the total when switching to predictions.
        return {patch:{stage:'predict',respondents:4,correct:2+answer}}
      }
      if(!Number.isInteger(answer)||answer<0||answer>4)return
      const correct=room.correct!
      const gap=Math.abs(answer-correct)
      return {
        patch:{phase:'reveal',answer,correct,answers:{you:answer,maya:3,finn:1,jo:2}},
        gain:gap===0?1000:gap===1?500:0,
      }
    },
  },

  punchline:{
    start:{stage:'write',prompt:'An honest slogan for an alarm clock',playoffs:true},
    guide:room=>room.stage==='write'?'Try a short joke. Your reply joins three others without names.'
      :room.stage==='playoff'&&room.phase!=='reveal'?'Your pick reached the playoff. Vote again to give a finalist another 500 points.'
      :room.phase!=='reveal'?'Pick your favorite. Nobody can vote for their own line.'
      :'Your reply got one vote. Every vote for your line earns you 500.',
    move(room,move){
      if(move.type!=='answer')return
      const answer=move.value
      if(room.stage==='write'){
        if(typeof answer!=='string'||!answer.trim())return
        return {patch:{
          stage:'vote',mine:2,
          choices:['We break dreams for a living.','Nine more minutes. Forever.',
            answer.trim(),'Your first argument of the day.'],
        }}
      }
      if(typeof answer!=='number'||answer===room.mine||!room.choices?.[answer])return
      const authors=['jo','maya','you','finn']
      if(room.stage==='vote'){
        const qualified=[1,1,1,0]
        qualified[answer]++
        const finalists=answer===0?[0,1]:[0,answer]
        const choices=finalists.map(i=>room.choices![i])
        playoffRounds.set(choices,{choices:room.choices,playoff:{qualified,finalists}})
        return {patch:{stage:'playoff',choices,mine:undefined,jury:{voted:1,total:2}}}
      }
      const {choices,playoff}=playoffRounds.get(room.choices)!
      const other=authors.find((id,i)=>id!=='you'&&!playoff.finalists.includes(i))!
      const vote=playoff.finalists[answer]
      return {patch:{phase:'reveal',answer:vote,choices,authors,playoff,mine:2,answers:{you:vote,[other]:0}},gain:500}
    },
  },

  whosaid:{
    start:{stage:'write',prompt:'Write one surprising fact about yourself.'},
    guide:room=>room.stage==='write'?'A made-up fact is fine for practice. Next you’ll guess a friend’s fact.'
      :room.phase!=='reveal'?'Jo runs a bakery. Finn loves hiking. Maya collects fossils. Who wrote it?'
      :room.answer==='jo'?'You found the baker! Jo’s own vote stays hidden. You get 500.'
      :'Jo wrote it. The author votes as a decoy, so only three votes count.',
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='string')return
      if(room.stage==='write'){
        if(!move.value.trim())return
        return {patch:{stage:'vote',prompt:'I once made a wedding cake on a moving train.'}}
      }
      const answer=move.value
      if(!room.players.some(p=>p.id===answer))return
      const author='jo'
      return {
        patch:{phase:'reveal',answer,author,answers:{you:answer,maya:'jo',finn:'maya'}},
        gain:answer===author?500:0,
      }
    },
  },

  sync:{
    start:{prompt:'Something you put on fries'},
    guide:room=>{
      if(room.phase!=='reveal')return 'Think of a sauce or seasoning. Try to write the same word as a friend.'
      if(room.canUndoMatch)return 'The scores changed right away. The host can undo a merge until the next round.'
      return 'Here you’re also the host. Try grouping “Salt” and “Sea salt” under Review matches.'
    },
    move(room,move){
      if(move.type==='reviewMatches'&&room.matches){
        const matches=move.undo?previousMatches.get(room.matches):combineMatches(room.matches,move.groups)
        if(!matches)return
        if(!move.undo)previousMatches.set(matches,room.matches)
        return {patch:{matches,matchRevision:move.revision+1,canUndoMatch:previousMatches.has(matches)},gain:matchPoints(matches,'you')}
      }
      if(move.type!=='answer'||typeof move.value!=='string'||!move.value.trim())return
      const answer=move.value.trim()
      const answers={maya:'Ketchup',finn:'Salt',jo:'Sea salt',you:answer}
      const matches:NonNullable<Room['matches']>=[]
      for(const [id,text] of Object.entries(answers)){
        const key=syncKey(text)
        const match=matches.find(group=>syncKey(group.text)===key)
        if(match)match.ids.push(id)
        else matches.push({text,ids:[id]})
      }
      matches.sort((a,b)=>b.ids.length-a.ids.length)
      const group=matches.find(g=>g.ids.includes('you'))!
      return {patch:{phase:'reveal',answer,answers,matches},gain:250*(group.ids.length-1)}
    },
  },
}
