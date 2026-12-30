import {instruments,mixSeconds,pause,styleFor} from '../../shared/music.mjs'
import {estimatePoints} from '../../shared/estimate.mjs'
import {positionOf,distanceKm,pointsForKm} from '../../shared/geography.mjs'
import {clueOffer,clueScore} from '../../shared/hints.mjs'
import {matchIdentity} from '../../shared/identityGuess.mjs'
import type {Example,Examples,Frame} from './model'
import type {Room} from '../protocol'

const cast=['you','maya','finn','jo']
const escapeArtist='Harry Houdini'
const escapeClues=['I was born in Budapest in 1874.','I travelled as a magician.','I escaped from handcuffs and locked boxes.','My stage name was Harry H…']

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
      if(m.type==='performFix'&&r.performance){
        const performance=r.performance.map((card,i)=>i===m.index?
          {...card,solved:!!m.guesser,guesser:m.guesser??undefined,revision:m.revision+1}:card)
        const solved=performance.filter(card=>card.solved).length
        const patch={performance,solved,passed:performance.length-solved}
        return r.phase==='reveal'?reveal(patch,solved*250):{patch}
      }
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
    guide:r=>r.phase==='reveal'?'Try changing a card below. You can fix a mistaken tilt before passing the phone.':
      r.flip?.step==='ready'?'Try two cards. In a real turn, you get three seconds to put the phone to your forehead.':
      r.solved||r.passed?'One more. Bring the phone upright between tilts.':'Imagine a friend says “A bird in a tuxedo.” Tilt down or tap Got it.',
    move:(r,m)=>{
      if(m.type==='flipReady')return {patch:{flip:{step:'live'},word:'Penguin',category:'Animals'}}
      if(r.phase==='reveal'&&m.type==='flipFix'&&r.performance){
        const performance=r.performance.map((card,i)=>i===m.index?{...card,solved:m.solved}:card)
        const solved=performance.filter(card=>card.solved).length
        return reveal({performance,solved,passed:performance.length-solved},solved)
      }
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
    start:{stage:'clues',speakers:cast,category:'Kitchen tools',role:'imposter',lastChance:true},
    advance:r=>r.stage==='clues'?'Read clues & vote':undefined,
    guide:r=>r.phase==='reveal'?r.lastGuess?.right?'You stole 500 points by guessing the word.':'You were bluffing. The insiders caught you and kept the round.':
      r.stage==='clues'?'Peek at your role. Invent a clue that fits your category, then hide your card.':
      r.stage==='steal'?'They caught you! What kitchen tool beats eggs into foam with wire loops?':
      'Maya says “eggs”, Finn says “wire” and Jo says “foam”. Pick someone to throw them off.',
    move:(r,m)=>{
      if(m.type==='continue')return {patch:{stage:'vote'}}
      if(m.type!=='answer')return
      if(r.stage==='vote')return {patch:{answers:{you:m.value},stage:'steal',lastGuess:{id:'you'}}}
      if(r.stage!=='steal'||typeof m.value!=='string')return
      const right=/^(?:(?:a|the) )?whisks?$/i.test(m.value.trim())
      return reveal({word:'Whisk',imposter:'you',caught:true,lastGuess:{id:'you',text:m.value,right},
        answer:r.answers!.you,answers:{...r.answers,maya:'you',finn:'you',jo:'finn'}},right?500:0)
    },
  },
  identity:{
    start:{category:'Historical Figures',identities:{maya:'Ada Lovelace',finn:'Homer',jo:'Cleopatra'},
      clues:[],clueCount:escapeClues.length,clueSpent:0},
    alternative:()=> 'Show me the answer',
    guide:r=>r.phase==='play'?'Try a name or open a clue. Wait for a free clue to save points.':
      r.first==='you'?'You got the first correct guess and a 300-point bonus.':'In person, ask friends yes-or-no questions for extra clues.',
    move:(r,m)=>{
      const opened=r.clues!.length
      const spent=r.clueSpent??0
      if(m.type==='openClue'&&m.index===opened){
        const {cost}=clueOffer(r.endAt-r.serverNow,r.endAt-Date.now(),opened)
        return {patch:{clues:escapeClues.slice(0,opened+1),clueSpent:spent+cost}}
      }
      const {correct,close}=matchIdentity({name:escapeArtist,aliases:['Houdini','Erik Weisz','Ehrich Weiss']},m.type==='answer'?String(m.value):'')
      if(!correct&&m.type!=='continue')return {patch:{},ack:{correct,close}}
      return {...reveal({identities:{...r.identities,you:escapeArtist},first:correct?'you':'maya',
        unaided:correct&&!opened?['you']:[]},correct?speed(r)+300+clueScore(opened,spent):0),ack:{correct}}
    },
  },
  estimate:{
    start:{prompt:'How many minutes pass in the month of April?',unit:'minutes'},
    guide:r=>r.phase==='play'?'Give it a shot. The other three players have made their guesses.':'Closest wins 1,000. Others within 10% get 500, or 250 within 25%. Aim for 5% when playing solo.',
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
    guide:r=>r.phase==='play'?'Turn up the volume. In a live game, music plays on the host’s device.':'Hear the missing part on its own, then replay both mixes to spot the difference.',
    move:(_,m)=>{
      if(m.type!=='answer')return
      return reveal({answer:m.value,correct:0,answers:{you:m.value,maya:0,finn:2,jo:0}},m.value===0?1000:0)
    },
  },
  jobs:{
    start:{featured:'you',word:'A microphone for a mouse',stage:'pitch'},
    guide:r=>r.featured==='maya'?(r.phase==='reveal'?
      r.answer===r.correct?'Exactly. The crumbs are cargo on a tiny boat.':'Maya pitched a ferry for ants. The crumbs are its cargo.':
      'Maya holds up a spoon. “Six legs, a huge puddle, a crumb to deliver. All aboard!” What is she selling?'):
      r.phase==='reveal'?'Maya and Jo guessed right. You earned 250 points for each.':
      r.stage==='pitch'?'Try selling a teaspoon. “Now even the tiniest singer can fill the room.”':
      'Your sample audience has voted. Reveal the guesses to see who got it.',
    alternative:r=>r.stage==='pitch'?'Try guessing instead':undefined,
    advance:r=>r.featured==='you'?'Reveal guesses':undefined,
    move:(r,m)=>{
      if(r.featured==='maya'&&m.type==='answer')return reveal({answers:{you:m.value,jo:1,finn:0},answer:m.value,correct:1},m.value===1?500:0)
      if(r.stage==='pitch'&&m.type==='continue')return {patch:{stage:'vote',featured:'maya',word:undefined,
        choices:['A diving board for a flea','A ferry for ants','A bathtub for a beetle']}}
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
    room.clock=12
    room.endAt=room.serverNow+room.clock*1000
  }
  return room
}
