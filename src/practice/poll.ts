import type {Example} from './model'

// A separate candy matchup keeps the practice question out of the live deck.
const sample={items:['Twizzlers','Kit Kat','Skittles','Twix'],period:'2017'}
const percentages=[45.5,76.8,63.1,81.6]

export const poll:Example={
  start:{prompt:'Which candy had the best win rate?',category:'Trick or treat',poll:sample},
  guide:room=>room.phase==='reveal'
    ?'Compare your order with the poll. Every pair in the right order earns 100 points.'
    :'Tap all four candies, starting with the one you think won most often. Then lock in your order.',
  move:(_room,move)=>{
    if(move.type!=='answer'||typeof move.value!=='string'||!/^[0-3]{4}$/.test(move.value)||new Set(move.value).size!==4)return
    const order=Array.from(move.value,Number)
    let gain=0
    for(const [i,index] of order.entries()){
      gain+=order.slice(i+1).filter(other=>percentages[index]>percentages[other]).length*100
    }
    const votes=[move.value,'1230','3102','2310']
    const totals=sample.items.map((_,i)=>votes.reduce((sum,vote)=>sum+vote.indexOf(String(i)),0))
    const result={
      percentages,ranks:totals.map(t=>1+totals.filter(v=>v<t).length),
      source:'FiveThirtyEight',url:'https://github.com/fivethirtyeight/data/tree/master/candy-power-ranking',
      license:'https://creativecommons.org/licenses/by/4.0/',
      note:'Win rate in head-to-head online votes against other Halloween treats.',
    }
    return {gain,patch:{phase:'reveal',endAt:0,answer:move.value,poll:{...sample,result}}}
  },
}
