import {instruments,mixSeconds,pause,styleFor} from '../../shared/music.mjs'
import {estimatePoints} from '../../shared/estimate.mjs'
import {positionOf,distanceKm,pointsForKm} from '../../shared/geography.mjs'
import type {Example,Examples,Frame} from './model'
import type {Room} from '../protocol'

const cast=['you','maya','finn','jo']
const escapeArtist='Harry Houdini'

function reveal(patch:Partial<Room>,gain?:number):Frame {
  return {patch:{...patch,phase:'reveal'},gain}
}

function speed(room:Room){
  const elapsed=Date.now()-room.serverNow
  return 500+Math.round(500*Math.max(0,1-elapsed/(room.endAt-room.serverNow)))
}

function perform(talk:boolean):Example{
  const cards=talk?[
    {word:'Lighthouse',avoid:['sea','light','ship']},
    {word:'Fountain',avoid:['water','coin','park']},
  ]:[
    {word:'Unfolding a deck chair'},
    {word:'Carrying a melting ice sculpture'},
  ]
  return {
    start:{performer:'you',solved:0,passed:0,turnIndex:1,...cards[0]},
    guide:r=>r.phase==='reveal'?'During a party you can play as many cards as time allows.':
      (r.solved||r.passed)?'One last card. Pass if the room gets stuck.':
        talk?'Describe the word. Imagine Jo gets it, then tap that name.':'Try a silent performance. Tap a friend’s name when they guess it.',
    move:(r,m)=>{
      if(m.type!=='perform')return
      const performance=[...r.performance??[],{word:r.word!,solved:m.solved,guesser:m.guesser}]
      const solved=r.solved!+Number(m.solved)
      const update={performance,solved,passed:performance.length-solved}
      if(performance.length>=cards.length)return reveal(update,solved*250)
      return {patch:{...cards[1],...update,turnIndex:2}}
    },
  }
}

export const core:Examples={
  flip:{
    start:{performer:'you',solved:0,passed:0,turnIndex:1,flip:{step:'ready'}},
    guide:r=>r.phase==='reveal'?'In a game you get up to a minute. Tap a card to fix a mistaken tilt before passing the phone.':
      r.flip?.step==='ready'?'Try two cards. In a real turn, you get three seconds to put the phone to your forehead.':
      r.solved||r.passed?'One more. Bring the phone upright between tilts.':'Imagine a friend says “A bird in a tuxedo.” Tilt down or tap Got it.',
    move:(r,m)=>{
      if(m.type==='flipReady')return {patch:{flip:{step:'live'},word:'Penguin',category:'Animals'}}
      if(m.type!=='perform')return
      const performance=[...r.performance??[],{word:r.word!,solved:m.solved}]
      const solved=r.solved!+Number(m.solved)
      const update={performance,solved,passed:performance.length-solved}
      return performance.length===2?reveal(update,solved):{patch:{...update,turnIndex:2,word:'Roller skates',category:'Objects'}}
    },
  },
  atlas:{
    start:{prompt:'Vilnius',category:'Europe',place:{country:'LT',labels:{pl:'Wilno',de:'Vilnius',uk:'Вільнюс',es:'Vilna',it:'Vilnius',ru:'Вильнюс',fr:'Vilnius',zh:'维尔纽斯',ja:'ヴィリニュス'}}},
    guide:r=>r.phase==='play'?'Start in northeastern Europe. Try a second tap to refine your pin.':'The lime target marks Vilnius. Select a friend to compare pins.',
    move:(r,m)=>{
      if(m.type!=='answer')return
      const point=positionOf(m.value)
      if(!point)return
      const coordinates:[number,number]=[25.28,54.69]
      const gain=pointsForKm(distanceKm(point,coordinates))
      return reveal({place:{...r.place!,coordinates},answer:m.value,answers:{you:m.value,maya:'21.32,53.98',finn:'28.4,57.3',jo:'24.64,55.11'}},gain)
    },
  },
  quiz:{
    start:{category:'Everyday science',prompt:'Which of these will float in a glass of fresh water?',
      choices:['A steel key','A cork stopper','A glass marble','A copper coin']},
    guide:r=>r.phase==='play'?'Pick one answer. A faster correct answer earns more points.':
      r.correct===r.answer?'You got it. In a live round, compare scores on the big screen.':'Look for the check mark to see the right answer.',
    move:(r,m)=>{
      if(m.type!=='answer')return
      return reveal({answer:m.value,correct:1,answers:{you:m.value,maya:1,finn:2,jo:1},
        fact:'Cork is full of tiny air pockets, making it less dense than water.'},m.value===1?speed(r):0)
    },
  },
  imposter:{
    start:{stage:'clues',speakers:cast,category:'Kitchen tools',word:'Whisk',role:'insider'},
    advance:r=>r.stage==='clues'?'Read clues & vote':undefined,
    guide:r=>r.phase==='reveal'?'Finn was bluffing. Only the imposter saw the category without a word.':
      r.stage==='clues'?'Tap the card. Think of one hint to say out loud, then hide it again.':
      'Maya says “eggs”, Finn says “sharp” and Jo says “foam”. Who’s bluffing?',
    move:(r,m)=>{
      if(m.type==='continue')return {patch:{stage:'vote'}}
      if(m.type!=='answer')return
      const caught=m.value==='finn'
      return reveal({answer:m.value,imposter:'finn',caught,answers:{you:m.value,maya:'finn',finn:'maya',jo:'you'}},caught?500:0)
    },
  },
  identity:{
    start:{category:'History',identities:{maya:'Ada Lovelace',finn:'Homer',jo:'Cleopatra'},
      clues:['I was born in Budapest in 1874.','I travelled as a magician.','I escaped from handcuffs and locked boxes.','My stage name was Harry H…']},
    advance:()=> 'Show me the answer',
    guide:r=>r.phase==='play'?'Try a name as clues appear. You can guess more than once.':
      r.first==='you'?'You got the first correct guess and a 300-point bonus.':'In person, ask friends yes-or-no questions for extra clues.',
    move:(r,m)=>{
      const guess=m.type==='answer'?String(m.value).toLowerCase().replace(/[^a-z]/g,''):''
      const correct=['harryhoudini','houdini','erikweisz','ehrichweiss'].includes(guess)
      if(!correct&&m.type!=='continue')return {patch:{},ack:{correct:false,close:guess.endsWith('houdni')}}
      return {...reveal({identities:{...r.identities,you:escapeArtist},first:correct?'you':'maya'},correct?speed(r)+300:0),ack:{correct}}
    },
  },
  estimate:{
    start:{prompt:'How many minutes pass in the month of April?',unit:'minutes'},
    guide:r=>r.phase==='play'?'Give it a shot. The other three players have made their guesses.':'The closest guess gets 1,000 points. Others within 10% still get 500.',
    move:(_,m)=>{
      if(m.type!=='answer')return
      const correct=43200
      const miss=Math.abs(Number(m.value)-correct)
      return reveal({answer:m.value,correct,answers:{you:m.value,maya:45000,finn:36000,jo:57600},
        fact:'April has 30 days. Multiply by 24 hours and then by 60 minutes.'},estimatePoints(miss,Math.min(miss,1800),correct))
    },
  },
  mime:perform(false),
  describe:perform(true),
  mix:{
    start:{audio:{track:3,missing:0},trackTitle:styleFor(3).name,choices:instruments},
    guide:r=>r.phase==='play'?'Turn up the volume. In a live game, music plays on the host’s device.':'Listen to the missing part on its own, then bring back the full band.',
    move:(_,m)=>{
      if(m.type!=='answer')return
      return reveal({answer:m.value,correct:0,answers:{you:m.value,maya:0,finn:2,jo:0}},m.value===0?1000:0)
    },
  },
  jobs:{
    start:{featured:'you',word:'A microphone for a mouse',stage:'pitch'},
    guide:r=>r.phase==='reveal'?'Maya and Jo guessed right. You earned 250 points for each.':
      r.stage==='pitch'?'Try selling a teaspoon. “Now even the tiniest singer can fill the room.”':
      'Your sample audience has voted. Reveal the guesses to see who got it.',
    advance:r=>r.stage==='vote'?'Reveal guesses':undefined,
    move:(r,m)=>{
      if(r.stage==='pitch'&&m.type==='answer')return {patch:{stage:'vote',choices:['A diving board for a flea',r.word!,'A wand for a magician']}}
      if(m.type==='continue')return reveal({answers:{maya:1,jo:1,finn:0},correct:1},500)
    },
  },
  spotlight:{
    start:{featured:'you',prompt:'What do you reach for first at a breakfast buffet?',
      choices:['Fresh fruit','A pastry','Coffee','Scrambled eggs']},
    guide:r=>{
      if(r.phase==='play')return 'Choose for yourself. Then guess how many of your friends will match you.'
      const count=Object.entries(r.answers??{}).filter(([id,pick])=>id!==r.featured&&pick===r.correct).length
      const matched=count===0?'Nobody matched you.':count===1?'One friend matched you.':count+' friends matched you.'
      return matched+(count===r.prediction?' You predicted it exactly!':' You predicted '+r.prediction+'. An exact guess earns 500.')
    },
    move:(_,m)=>{
      if(m.type!=='answer')return
      const friends={maya:1,finn:2,jo:1}
      const count=Object.values(friends).filter(x=>x===m.value).length
      return reveal({answers:{...friends,you:m.value},prediction:m.prediction,answer:m.value,correct:Number(m.value)},count===m.prediction?500:0)
    },
  },
}

export function prepare(room:Room){
  if(room.game==='mix')room.unlockAt=room.serverNow+1000*(mixSeconds(3)+pause+1.6)
  if(room.game==='identity'){
    room.pace=.2
    room.endAt=room.serverNow+12000
  }
  return room
}
