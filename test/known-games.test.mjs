import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../shared/games.mjs'
import {knownNames,respell,similarTo} from '../shared/known-games.mjs'
import {searchedSubjects,searchedTopic} from '../shared/search-topics.mjs'
import {validTopics} from '../server/deal.mjs'

test('every familiar name leads to real games, best match first',()=>{
  assert.equal(new Set(knownNames).size,knownNames.length)
  for(const name of knownNames){
    const {exact,games:ids}=similarTo(name)
    assert.ok(exact&&ids.length,name)
    for(const id of ids)assert.ok(games[id],name+' names an unknown game: '+id)
  }
  assert.equal(similarTo('pictionary').games[0],'draw')
  assert.equal(similarTo('the price is right').games[0],'estimate')
  assert.equal(similarTo('picti').exact,false)
  assert.equal(similarTo('pic'),undefined)
  assert.equal(similarTo('sourdough'),undefined)
})

test('one slip in a longer word is forgiven',()=>{
  const words=['music','trivia','charades','match','driving','geography']
  assert.equal(respell('musik',words),'music')
  assert.equal(respell('trivai',words),'trivia')
  assert.equal(respell('charads',words),'charades')
  assert.equal(respell('geogrphy',words),'geography')
  assert.equal(respell('math',words),undefined)
  assert.equal(respell('drinking',words),undefined)
})

test('a searched topic is a category the game can deal',()=>{
  assert.equal(new Set(searchedSubjects).size,searchedSubjects.length)
  for(const word of searchedSubjects){
    const found=['quiz','vault','identity'].flatMap(game=>{
      const topic=searchedTopic(game,word)
      if(topic)assert.ok(validTopics(game,[topic]),word+' in '+game)
      return topic??[]
    })
    assert.ok(found.length,word)
  }
  assert.equal(searchedTopic('quiz','chemistry'),'Chemistry')
  assert.equal(searchedTopic('draw','chemistry'),undefined)
  assert.equal(searchedTopic('quiz','trivia'),undefined)
})
