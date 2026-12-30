import type {CloseUp,Room,Stock} from '../protocol'
import type {Examples,Frame} from './model'
import {pressScore} from '../../shared/press.mjs'
import {shopValue,shopBonus} from '../../shared/shop.mjs'
import {skyTops,skyHits,skyClue,validSkyOrder} from '../../shared/sky.mjs'
import {completed} from '../../shared/spotted.mjs'
import {timingPoints} from '../../shared/estimate.mjs'

const practiceHands=[
  [{number:12,symbol:2},{number:8,symbol:0},{number:10,symbol:0}],
  [{number:11,symbol:1},{number:7,symbol:2},{number:9,symbol:1}],
  [{number:6,symbol:2},{number:5,symbol:0},{number:2,symbol:1}],
  [{number:3,symbol:0},{number:1,symbol:1},{number:4,symbol:1}],
]
const shelfItems=['drum','camera','apple','rocket','mug','fries','tent','key','duck']

// Interval highlights every winner. Circuit ranks all four paths by score.
// The rehearsal applies the human player's gain after merging this patch.
function reveal<T extends string|number>(
  room:Room,answers:Record<string,T>,score:(value:T)=>number,details:Partial<Room>={},
):Frame{
  const players=room.players.map(player=>{
    if(player.id===room.me)return player
    const gain=score(answers[player.id])
    return {...player,answered:true,gain,score:gain}
  })
  const answer=answers[room.me]
  return {gain:score(answer),patch:{phase:'reveal',endAt:0,answer,answers,players,...details}}
}

function team(hits:number){
  return {hits,total:4,perfect:hits===4?1:0}
}

function matches(attempt:string,order:string){
  return [...attempt].filter((tile,i)=>tile===order[i]).length
}

const stalls=[
  'Apples','Bikes','Books','Vinyl',
  'Plants','Bread','Donuts','Coffee',
  'Watches','Flowers','Pizza','Cakes',
  'Bags','Maps','Cameras','Shirts',
]
const clues=[
  {text:'It’s to the right of Bread.',fits:(i:number)=>i%4>1},
  {text:'It’s below Books.',fits:(i:number)=>i>=4},
  {text:'It’s above Pizza.',fits:(i:number)=>i<8},
  {text:'It’s to the left of Coffee.',fits:(i:number)=>i%4<3},
].map(({text,fits},index)=>({text,index,orphan:false,spots:stalls.map((_,i)=>i).filter(fits)}))

// Three food loops meet at S, so the last tile of each loop is a fork.
const foods=['icing','salsa','eggs','greens','pickle','adobo','salami','olives','syrup']
function links(path:string){
  return Array.from(path.slice(1),(_,i)=>path.slice(i,i+2))
}

const traders=['you','maya','finn','jo']
const shelves=[
  ['watch','apple','ring','key'],
  ['brush','gift','umbrella','tennis'],
  ['trumpet','passport','berry','magnet'],
  ['boots','pizza','drum','radio'],
].map(row=>row.map((item,i)=>({item,price:[5,4,2,1][i]})))

// Re-create the short draft from our picks. Sample shoppers always take
// the largest immediate gain, so an item never appears in multiple shops.
function practiceDraft(chosen:Stock[]){
  const shelvesByOwner=traders.map(():Stock[]=>[])
  let trays=shelves
  for(const selected of chosen){
    const left=trays.map((cards,i)=>{
      const stock=shelvesByOwner[i]
      const picked=i===0?selected:cards.reduce((best,card)=>
        shopValue([...stock,card])>shopValue([...stock,best])?card:best)
      stock.push(picked)
      return cards.filter(c=>c.item!==picked.item)
    })
    trays=[left[3],...left.slice(0,3)]
  }
  const shops=traders.map((id,i)=>({id,stock:shelvesByOwner[i],bonus:shopBonus(shelvesByOwner[i])}))
  return {tray:trays[0],shops}
}

export const skill:Examples={
  shop:{
    start:{shop:{traders,pick:1,tray:shelves[0],stock:[],auto:[]}},
    guide:r=>r.phase==='reveal'?'Compare the shop totals. Which items earned a matching bonus?':
      r.shop?.pick===1?'Take one item. The rest go to Maya. Try the apple to start a food collection.':
      r.shop?.pick===2?'Jo’s tray is here. Match a category to earn 3 bonus points.':
      'This is your last pick. Three of a kind earn a 9-point bonus.',
    move(r,m):Frame|undefined{
      if(m.type!=='answer'||typeof m.value!=='number')return
      const item=r.shop?.tray?.[m.value]
      if(!item)return
      const stock=[...r.shop!.stock!,item]
      const {tray,shops}=practiceDraft(stock)
      if(stock.length<3)return {patch:{shop:{traders,stock,pick:stock.length+1,tray,auto:[]}}}
      const players=r.players.map((p,i)=>{
        const gain=shopValue(shops[i].stock)
        return {...p,answered:true,score:gain,gain}
      })
      return {patch:{phase:'reveal',shop:{traders,shops,stock,pick:3,auto:[]},players}}
    },
  },
  sky:{
    start:{stage:'align',sky:{targets:[1,2,0],max:12,hand:practiceHands[0]}},
    guide:r=>r.phase==='reveal'?r.team?.perfect?'Every top card matches. In live play you get a different hand each round.':
      'See one way to play your cards. Each column takes the symbol on its highest card.':
      r.stage==='retry'?'Use the clue. Let 8 lose to the moon, then save the stronger sun for last.':
      'Tap three cards in order. Your 12 will beat every card, so put it under the star.',
    move(r,m):Frame|undefined{
      if(m.type!=='answer'||typeof m.value!=='string'||!validSkyOrder(m.value))return
      const sky=r.sky!
      const tops=skyTops(practiceHands,[m.value])
      const hits=skyHits(sky.targets,tops)
      const order='102'
      const correct=hits===3
      if(!correct&&r.stage==='align')return {patch:{stage:'retry',sky:{
        ...sky,first:tops,previous:m.value,clue:skyClue(order,1),
      }}}
      const show=correct?{}:{order,solution:skyTops(practiceHands,[order])}
      return {patch:{phase:'reveal',answer:m.value,sky:{...sky,tops,...show},
        team:{hits,total:3,perfect:Number(correct)}},ack:{correct}}
    },
  },
  lens:{
    start:{endAt:0,columns:3,prompt:'Under Glass',lens:{tiles:shelfItems.map((item,i):CloseUp=>i===4?
      {item,center:[.633,.303],choices:['ship','mug','compass','radio'],removed:[]}:
      {item,center:[.5,.5],choices:[],removed:[],stars:3,by:['maya','finn','jo'][i%3]})}},
    guide:r=>r.phase==='reveal'?'You finished the board together. Anyone can join a live game in progress.':
      r.lens?.tiles[4].removed.length?'The picture zoomed out for everyone. Try one of the remaining objects.':
      'Tap the last close-up in the middle. Can you match it to an object?',
    move(r,m):Frame|undefined{
      if(m.type!=='uncover')return
      const tiles=[...r.lens!.tiles]
      const tile=tiles[m.slot]
      if(!tile||tile.stars!==undefined||tile.removed.includes(m.pick))return
      const correct=tile.choices[m.pick]===tile.item
      const removed=correct?tile.removed:[...tile.removed,m.pick]
      const done=correct||removed.length===3
      tiles[m.slot]={...tile,removed,stars:done?3-removed.length:undefined,by:correct?r.me:undefined}
      return {patch:{phase:done?'reveal':'play',lens:{tiles,last:m.slot}},ack:{correct}}
    },
  },
  shelf:{
    start:{stage:'study',prompt:'Lost & Found',shelf:{items:shelfItems}},
    guide:r=>r.phase==='reveal'?r.shelf?.hits===4?'Perfect! All four players answered correctly.':'Each correct answer adds one point for everyone.':
      r.stage==='study'?'Look closely at the middle row, then hide the shelf. The clock runs only in a live game.':
      'What was in the middle of the shelf? Everyone gets a different question.',
    advance:r=>r.stage==='study'?'Hide shelf':undefined,
    move:(r,m)=>{
      if(r.stage==='study'&&m.type==='continue')return {patch:{stage:'vote',shelf:{
        question:{kind:'name',space:5,choices:['apple','fries','mug','drum']},
      }}}
      if(r.phase!=='play'||m.type!=='answer')return
      const hits=m.value===2?4:3
      return {patch:{phase:'reveal',answer:m.value,shelf:{
        items:shelfItems,question:{...r.shelf!.question!,correct:2},hits,count:4,
      },team:team(hits)}}
    },
  },
  spotted:{
    start:{
      endAt:0,prompt:'At dinner',
      spotted:{
        card:['Someone offers tea','A glass is refilled','A toast is made','“Pass the salt”','Someone serves dessert','A dish comes back empty','A timer rings','“One more?”','A story gets a laugh'],
        marked:[0,1],swapped:false,
        stats:[{id:'you',hits:2,lines:0},{id:'maya',hits:5,lines:1},{id:'finn',hits:2,lines:0},{id:'jo',hits:4,lines:1}],
      },
    },
    guide:r=>r.phase==='reveal'?'Every line counts. In a live game you can keep playing until the host finishes.':
      r.spotted!.stats[0].lines?'You’ve made a line! Try for another or see the group result.':
      r.spotted!.marked!.includes(0)&&r.spotted!.marked!.includes(1)?'Pretend you saw the top right moment. Tap it to make a line.':
      'Mark three moments in a row. Tap again if you change your mind.',
    advance:()=> 'Finish practice',
    move:(r,m)=>{
      if(r.phase==='reveal')return
      if(m.type==='continue')return {patch:{phase:'reveal'}}
      if(m.type!=='spot')return
      const data=r.spotted!
      const card=[...data.card!]
      const swap=m.op==='swap'
      if(swap){
        if(data.swapped||data.marked!.includes(m.slot))return
        card[m.slot]='Someone folds a napkin'
      }
      const marked=m.op==='mark'?[...new Set([...data.marked!,m.slot])]:
        m.op==='clear'?data.marked!.filter(i=>i!==m.slot):data.marked!
      const lines=completed(marked).length
      const stats=[{id:'you',hits:marked.length,lines},...data.stats.slice(1)]
      const last=m.op==='mark'?{id:'you',prompt:m.prompt,newLines:lines-data.stats[0].lines}:undefined
      return {patch:{spotted:{card,marked,swapped:swap||data.swapped,stats,last}}}
    },
  },
  train:{
    start:{
      stage:'inspect',prompt:'Who left a red scarf on the train?',choices:['Ben','Nora','Kit','Aya'],
      team:{hits:0,total:0,perfect:0},
      train:{
        stops:['Abbey','Elm','Pier','Mill','Tower'],
        tickets:[
          {from:0,to:1,stamp:'Moon'},{from:1,to:3,stamp:'Moon'},
          {from:2,to:4,stamp:'Sun'},{from:3,to:4,stamp:'Star'},
        ],clues:['Their ticket didn’t have the Sun stamp.'],
      },
    },
    guide:r=>r.phase==='reveal'?'Nora had a Moon stamp and boarded at Elm. The team solved the case.':
      r.stage==='inspect'?'Tap a ticket to investigate. Your first pick doesn’t affect the vote.':
      'Maya says “After Abbey.” Finn says “No Star stamp.”',
    move:(r,m)=>{
      if(m.type!=='answer'||typeof m.value!=='number')return
      if(r.stage==='inspect')return {patch:{stage:'vote',train:{...r.train!,suspicion:m.value,extra:'They rode at least two stops.'}}}
      return {patch:{
        phase:'reveal',correct:1,fact:'Nora rode from Elm to Mill with the Moon stamp.',answer:m.value,
        answers:{you:m.value,maya:1,finn:1,jo:1},team:{hits:1,total:1,perfect:m.value===1?1:0},
        train:{...r.train!,ruledOut:['Boarded at Abbey',null,'Sun stamp','Star stamp'],
          clues:[...r.train!.clues,'They boarded after Abbey.','Their ticket didn’t have the Star stamp.']},
      }}
    },
  },
  press:{
    start:{pattern:'000121312'},
    guide:r=>r.phase==='play'?'Copy the highlighted stamp. Start with coral peaks pointing up. Tap both Ready buttons to print.':
      'Exact matches earn 200 points. In a live game, a fast perfect row gets a bonus.',
    move:(r,m)=>{
      if(m.type!=='answer'||typeof m.value!=='string')return
      return reveal(r,{you:m.value,maya:'000110312',finn:'012121312',jo:'001202312'},v=>pressScore(r.pattern!,v))
    },
  },
  signal:{
    start:{
      call:{id:'maya',symbol:'Ghost'},
      choices:['Heart','Bike','Camera','Pizza','Key','Apple'],
      team:{hits:0,total:0,perfect:0},
    },
    guide:room=>room.phase==='play'?'Read your cue to Maya. Jo calls to you, “Tap Pizza!”'
      :room.team?.perfect?'You heard Jo and Maya heard you. All four signals landed!'
      :'Jo called Pizza for you. Maya got your Ghost signal.',
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='number')return
      const chosen=room.choices?.[move.value]
      if(!chosen)return
      const calls=[
        {from:'you',to:'maya',symbol:'Ghost',chosen:'Ghost',correct:true},
        {from:'maya',to:'finn',symbol:'Flame',chosen:'Flame',correct:true},
        {from:'finn',to:'jo',symbol:'Moon',chosen:'Moon',correct:true},
        {from:'jo',to:'you',symbol:'Pizza',chosen,correct:chosen==='Pizza'},
      ]
      return reveal(room,{you:move.value,maya:4,finn:1,jo:3},()=>0,{
        calls,call:undefined,choices:undefined,team:team(calls.filter(c=>c.correct).length),
      })
    },
  },

  recall:{
    start:{pattern:'1593'},
    guide:room=>room.phase==='play'?'Watch four flashes. Tap the tiles in the same order, then lock in.'
      :room.answer===room.pattern?'All four in order! A perfect sequence earns a 300-point bonus.'
      :'Each green tile earned 150 points for being in the right spot.',
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='string'||!/^[1-9]{4}$/.test(move.value))return
      const order=room.pattern!
      return reveal(room,{you:move.value,maya:'1593',finn:'1953',jo:'1596'},
        attempt=>150*matches(attempt,order)+(attempt===order?300:0))
    },
  },

  interval:{
    start:{targetMs:3200},
    guide(room){
      if(room.phase==='play')return 'Count to three, hold a beat longer, then lift your finger.'
      const gap=Number(room.answer)-room.targetMs!
      return gap===0?'Right on the dot! You earned 1,000 points.'
        :`You let go ${Math.abs(gap)} ms ${gap<0?'early':'late'}. Closest wins, including ties.`
    },
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='number'||!Number.isInteger(move.value)||move.value<0)return
      const answers={you:move.value,maya:3482,finn:2984,jo:3641}
      const distance=(ms:number)=>Math.abs(ms-room.targetMs!)
      const best=Math.min(...Object.values(answers).map(distance))
      return reveal(room,answers,ms=>timingPoints(distance(ms),best))
    },
  },

  market:{
    start:{stage:'pin',choices:stalls,market:{size:4,hints:[clues[0]]}},
    guide(room){
      if(room.phase==='reveal')return room.team?.perfect?'Everyone met at Donuts! All four pins solved the map.'
        :'The clues meet at Donuts. Everyone needs to pin that stall.'
      if(room.stage==='retry')return 'One more try. Look between Books and Pizza, just right of Bread.'
      return 'Maya says below Books. Finn says above Pizza. Jo says left of Coffee.'
    },
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='number'||!stalls[move.value])return
      const correct=stalls.indexOf('Donuts')
      if(room.stage==='pin'&&move.value!==correct)return {patch:{stage:'retry'}}
      const answers={you:move.value,maya:correct,finn:correct,jo:correct}
      return reveal(room,answers,()=>0,{
        correct,market:{size:4,hints:clues},team:team(move.value===correct?4:3),
      })
    },
  },

  circuit:{
    start:{choices:foods},
    guide:room=>room.phase==='play'?'Try salami, then icing. Keep linking foods or lock in a shorter path.'
      :'Tap a player to compare paths. Each green link earned an extra 50.',
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='string')return
      const path=move.value
      if(!/^[0-8]{2,9}$/.test(path)||new Set(path).size!==path.length)return
      if(links(path).some(([a,b])=>foods[Number(a)].at(-1)!==foods[Number(b)][0]))return
      const answers={you:path,maya:'842157603',finn:'6031578',jo:'578426'}
      const all=Object.values(answers).flatMap(links)
      const rare=all.filter(link=>all.indexOf(link)===all.lastIndexOf(link))
      return reveal(room,answers,route=>{
        const bonus=links(route).filter(link=>rare.includes(link)).length*50
        return (route.length-1)*100+bonus+(route.length===9?200:0)
      },{example:'157603842',rare})
    },
  },

  timeline:{
    start:{choices:[
      'The first Oreo cookies go on sale',
      'Pop-Tarts hit US shelves',
      'An Atlanta pharmacy sells the first Coca-Cola',
      'The first McDonald’s opens in California',
    ]},
    guide:room=>room.phase==='play'?'Build a snack timeline. Tap the oldest treat first.'
      :room.answer==='2031'?'Four for four! Coca-Cola came 26 years before Oreos.'
      :'Each event in the right spot earned 250 points. Check the dates below.',
    move(room,move){
      if(move.type!=='answer'||typeof move.value!=='string'||[...move.value].sort().join('')!=='0123')return
      return reveal(room,{you:move.value,maya:'2301',finn:'2031',jo:'0213'},
        order=>250*matches(order,'2031'),{years:[1912,1964,1886,1940]})
    },
  },
}
