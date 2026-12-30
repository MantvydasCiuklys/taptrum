import type {Point,Stroke} from '../protocol'
import type {Examples} from './model'
import {editText} from '../../shared/editText.mjs'

// The same 800 × 500 drawing space as the live canvas.
const ink='#211934', pink='#f33a66', gold='#ffb624', violet='#8751ef'
function line(color:string,size:number,...points:Point[]):Stroke{
  return {color,size,points}
}

function coil(start:number,turns:number,inner:number,outer:number){
  return Array.from({length:121},(_,i):Point=>{
    const angle=start+turns*2*Math.PI*i/120
    const radius=inner+(outer-inner)*i/120
    return [Math.round(358+radius*Math.cos(angle)),Math.round(183+radius*Math.sin(angle))]
  })
}

const lollipop=[
  line(ink,30,[421,298],[507,448]),
  line('#ffffff',12,[421,298],[507,448]),
  line(pink,24,...coil(0,2.5,3,122)),
  line(gold,14,...coil(Math.PI,2.25,3,110)),
  line(ink,12,...coil(0,1,137,137)),
  line(gold,12,[190,112],[151,88]),
  line(gold,12,[180,158],[131,159]),
  line(pink,12,[516,88],[542,55]),
  line(pink,12,[536,136],[576,121]),
]

const partyCat=[
  line(ink,13,[259,244],[248,149],[322,206],[370,196],[442,196],[484,206],
    [556,146],[543,243],[566,283],[569,321],[557,361],[525,393],[470,413],
    [411,421],[350,417],[298,402],[255,376],[232,340],[231,294],[259,244]),
  line(pink,11,[274,212],[269,187],[290,205]),
  line(pink,11,[513,205],[535,185],[530,213]),
  line(ink,26,[336,283]),line(ink,26,[465,283]),
  line(pink,16,[389,309],[412,309],[400,319],[389,309]),
  line(ink,10,[400,324],[400,340],[386,354],[370,356],[357,345]),
  line(ink,10,[400,340],[414,354],[431,356],[443,344]),
  line(ink,9,[287,320],[180,303]),line(ink,9,[286,342],[186,367]),
  line(ink,9,[518,321],[621,304]),line(ink,9,[516,342],[616,366]),
  line(gold,22,[376,119],[426,101]),line(gold,22,[354,170],[446,140]),
  line(violet,14,[326,203],[396,44],[478,204],[403,196],[326,203]),
  line(pink,44,[396,44]),
  line(gold,12,[147,197],[150,226]),line(gold,12,[134,215],[166,209]),
  line(pink,13,[191,60],[173,91],[208,94],[200,120]),
  line(violet,13,[633,199],[662,181],[641,156],[670,134]),
  line(gold,12,[553,52],[562,87]),line(gold,12,[541,74],[577,65]),
]

const relayPrompt='A snowman with cat ears'
const truth=['1992','28,800 bath toys','the North Pacific']

export const creative:Examples={
  bill:{
    start:{stage:'write',bill:{
      pictures:['fox','island','bee','watch','bridge','violin'],
      crews:[
        {members:['you','maya'],director:'you',target:2,score:0,ideas:['A Sting in the Tale','The Honey Heist']},
        {members:['jo','finn'],director:'jo',score:0,ready:true},
      ],
    }},
    guide:r=>r.phase==='reveal'?'Each crew can earn 2 points at home and 1 for spotting the other crew’s poster.':
      r.stage==='write'?'You direct Dawn. Give your poster a title or pick a suggestion to use.':
      'Your crew is guessing your title. Can you spot the poster for Dusk’s movie?',
    move(r,m){
      const {pictures,crews:[dawn,dusk]}=r.bill!
      if(m.type==='title'&&r.stage==='write')return {patch:{stage:'vote',bill:{pictures,crews:[
        {...dawn,ready:true,ideas:undefined,title:m.text},{...dusk,title:'Only the Tide for Company'},
      ]}}}
      if(m.type!=='matchPosters'||r.stage!=='vote')return
      const away=Number(m.picks[1]===1)
      return {patch:{phase:'reveal',bill:{pictures,ballot:m.picks,crews:[
        {...dawn,home:[1,1],away:[away,2],gain:2+away,score:2+away},
        {...dusk,target:1,home:[1,1],away:[0,2],gain:2,score:2},
      ]}}}
    },
  },
  draw:{
    start:{drawer:'you',stage:'chooseWord',drawWords:['Cactus','Umbrella','Sailboat'],total:2},
    alternative:r=>r.stage==='chooseWord'?undefined:r.drawer==='you'?'Try guessing':'Show answer',
    guide:r=>r.phase==='reveal'?'Faster guesses earn more. Maya gets 500 points for each correct guess.':
      r.stage==='chooseWord'?'Only the artist sees the words. Choose one to try the drawing tools.':
      r.drawer==='you'?'Sketch on your phone. The big screen shows each stroke. Try guessing when you’re ready.':
      r.guesses?.some(g=>g.id==='you')?'Try again. Think of a sweet you hold by the stick.':
      'What’s Maya drawing? Type a guess. You can try as many times as you like.',
    move:(r,m)=>{
      if(r.phase!=='play')return
      if(r.stage==='chooseWord'&&m.type==='chooseWord')return {patch:{stage:undefined,drawWords:undefined,word:r.drawWords![m.index]}}
      if(r.drawer==='you'&&m.type==='continue'){
        const now=Date.now()
        return {patch:{drawer:'maya',word:undefined,round:2,serverNow:now,endAt:now+60000,picture:lollipop,guesses:[
          {id:'finn',text:'pinwheel',correct:false},
          {id:'jo',text:'a snail',correct:false},
        ]}}
      }
      if(m.type==='continue')return {patch:{phase:'reveal',word:'lollipop'},gain:0}
      if(m.type!=='answer')return
      const text=String(m.value).trim()
      const guess=text.toLowerCase().replace(/^(a|the)\s+/,'').replace(/[^a-z]/g,'')
      const correct=['lollipop','lollypop','lolly','sucker','candyonastick'].includes(guess)
      const guesses=[...r.guesses??[],{id:'you',text:correct?'':text,correct}].slice(-10)
      if(!correct)return {patch:{guesses},ack:{correct}}
      const remaining=Math.max(0,(r.endAt-Date.now())/(r.endAt-r.serverNow))
      return {patch:{phase:'reveal',word:'lollipop',guesses},ack:{correct},gain:500+Math.round(500*remaining)}
    },
  },
  relay:{
    start:{stage:'sketch',total:2,prompt:relayPrompt},
    guide:r=>r.phase==='reveal'?
      r.chainIndex===0?'Story 1 of 2. See your sketch with Finn’s sample caption.':
        'Story 2 of 2. Compare Maya’s drawing with your caption.':
      r.stage==='sketch'?'Draw the scene for Finn. Keep the words off your canvas.':
      'Finn has your drawing. Give Maya’s sketch a caption in your own words.',
    move:(r,m)=>{
      if(r.stage==='sketch'&&m.type==='relay'&&m.strokes.length){
        return {patch:{stage:'caption',round:2,prompt:'',picture:partyCat,mySketches:[m.strokes]}}
      }
      const sketch=r.mySketches?.[0]
      if(!sketch||r.stage!=='caption')return
      if(r.phase==='play'?m.type!=='answer':m.type!=='showChain')return
      const answer=m.type==='answer'?String(m.value):String(r.answer)
      const index=m.type==='showChain'?m.index:0
      const step=m.type==='showChain'?m.step??0:0
      const stories=[
        [{text:relayPrompt},{id:'you',strokes:sketch},{id:'finn',text:'Two snowballs in a cat costume'}],
        [{text:'A cat at a birthday party'},{id:'maya',strokes:partyCat},{id:'you',text:answer}],
      ]
      const chain=stories[index]
      if(!chain?.[step])return
      return {patch:{phase:'reveal',answer,chain,chainStep:step,chainIndex:index,chainCount:stories.length,chainLength:chain.length},gain:0}
    },
  },
  frame:{
    start:{stage:'sketch',total:4,prompt:'A snail winning a marathon'},
    guide:r=>r.phase==='reveal'?'Finn fell for your title. That earns 250 points, plus 500 if you spotted the real one.':
      r.stage==='sketch'?'Draw this title. In a game, your friends invent fakes for it next.':
      r.stage==='write'?'Maya drew this. Make up a title that could be the real one.':
      'Which title was Maya given? You can’t vote for your own.',
    move:(r,m)=>{
      if(r.phase!=='play')return
      if(r.stage==='sketch')return m.type==='sketch'&&m.strokes.length?
        {patch:{stage:'write',prompt:'',frame:{strokes:partyCat,step:1,count:1}}}:undefined
      if(m.type!=='answer')return
      if(r.stage==='write'&&typeof m.value==='string')return {patch:{
        stage:'vote',mine:1,frame:{artist:'maya',strokes:partyCat},
        choices:['A tiger guarding a cake',m.value,'A cat at a birthday party','A king meeting a mouse'],
      }}
      if(typeof m.value!=='number'||m.value===1)return
      return {patch:{phase:'reveal',correct:2,answer:m.value,authors:['finn','you','','jo'],
        answers:{finn:1,jo:2,you:m.value}},gain:m.value===2?750:250}
    },
  },
  museum:{
    start:{stage:'write',prompt:'Aglet'},
    guide:r=>r.phase==='reveal'?'Maya picked your bluff. That earns 250 points, plus 500 if you found the real label.':
      r.stage==='write'?'Make up a plausible use for an aglet. Try a short phrase starting with “A” or “An”.':
      'Which of these is real? You can’t vote for your own label.',
    move:(r,m)=>{
      if(r.phase!=='play'||m.type!=='answer')return
      if(r.stage==='write'&&typeof m.value==='string'){
        const choices=['A silver stamp for marking loaves of bread',m.value,
          'A protective tip on the end of a shoelace','A glass rod for measuring rainfall',
          'A small bell tied to a hawk’s leg','A wooden tool for curling ribbons']
        return {patch:{stage:'vote',mine:1,choices}}
      }
      if(r.stage!=='vote'||typeof m.value!=='number'||m.value===1)return
      return {patch:{phase:'reveal',correct:2,answer:m.value,authors:['maya','you','','jo','','finn'],
        answers:{maya:1,jo:0,finn:2,you:m.value},fact:'The tip keeps the lace from fraying and makes it easier to thread through an eyelet.'},
        gain:m.value===2?750:250}
    },
  },
  edit:{
    start:{stage:'edit',editor:'you',prompt:'In {0}, a cargo ship lost {1} in {2}.',
      choices:truth,decoys:['2007','12,000 beach balls','the Indian Ocean']},
    advance:r=>r.stage==='dispute'?'Reveal votes':undefined,
    guide:r=>r.phase==='reveal'?'Finn spotted your edit. You earned 500 points each for fooling Maya and Jo.':
      r.stage==='edit'?'Pick one detail to change. Use a suggestion or write your own bluff.':
      'Read the story aloud. Maya, Finn and Jo are trying to spot your edit.',
    move:(r,m)=>{
      if(r.phase!=='play')return
      if(r.stage==='edit'&&m.type==='answer'&&typeof m.value==='number'){
        const correct=m.value
        const replacement=m.replacement===undefined?r.decoys![correct]:editText(m.replacement,truth[correct])
        if(!replacement)return
        const choices=truth.map((text,i)=>i===correct?replacement:text)
        return {patch:{stage:'dispute',correct,choices,decoys:undefined}}
      }
      if(r.stage!=='dispute'||m.type!=='continue')return
      const i=r.correct!
      return {patch:{phase:'reveal',original:truth,answers:{maya:(i+1)%3,finn:i,jo:(i+2)%3},
        fact:'The drifting ducks, frogs, turtles and beavers helped scientists study ocean currents.'},gain:1000}
    },
  },
}
