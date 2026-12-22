import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pastedQuiz, pastedSecrets } from '../shared/paste.mjs'

const right = cards => cards.map(card => [card.question, card.choices[card.correct], card.choices.length])
const expected = [['Where did we first meet?', 'Kaunas', 4], ['Who snores?', 'Dom', 4]]

test('a pasted quiz can be rows from a spreadsheet, a table or a note', () => {
  for (const text of [
    'Where did we first meet?\tKaunas\tVilnius\tRiga\tTallinn\nWho snores?\tDom\tIeva\tJonas\tNobody',
    '1. Where did we first meet? | Kaunas | Vilnius | Riga | Tallinn\n\n2) Who snores? ; ignored',
    '| Where did we first meet? | Kaunas | Vilnius | Riga | Tallinn |\r\n|---|---|---|---|---|\r\n| Who snores? | Ieva | Dom ✓ | Jonas | Nobody |',
    'Where did we first meet?;Kaunas;Vilnius;Riga;Tallinn\nWho snores?;Dom;Ieva;Jonas;Nobody',
  ]) {
    if (text.includes('ignored')) assert.throws(() => pastedQuiz(text), /Question 2 · Put a question and four answers/)
    else assert.deepEqual(right(pastedQuiz(text)), expected)
  }
})

test('a pasted quiz can list the answers under each question', () => {
  for (const text of [
    'Where did we first meet?\nKaunas\nVilnius\nRiga\nTallinn\n\nWho snores?\nDom\nIeva\nJonas\nNobody',
    '1. Where did we first meet?\nA) Vilnius\nB) Kaunas\nC) Riga\nD) Tallinn\nAnswer: B\n2. Who snores?\nA) Ieva\nB) Jonas\nC) Dom\nD) Nobody\nCorrect answer: Dom',
    'Q1: Where did we first meet?\n- Vilnius\n- *Kaunas*\n- Riga\n- Tallinn\nQ2: Who snores?\na. Ieva\nb. Jonas\nc. Dom (correct)\nd. Nobody',
    '**1. Where did we first meet?**\nA) Vilnius\nB) **Kaunas**\nC) Riga\nD) Tallinn\n\n**2. Who snores?**\nA) Ieva\nB) Jonas\nC) Dom ✅\nD) Nobody',
  ]) assert.deepEqual(right(pastedQuiz(text)), expected)
  assert.throws(() => pastedQuiz('Who snores?\nDom\nIeva'), /Question 1 · Add four answers.*found 2/)
  assert.throws(() => pastedQuiz('Who snores?\nA) Dom\nB) Ieva\nC) Jo\nD) Al\nAnswer: Zed'), /“Zed” isn’t one of the answers/)
})

test('the right answer moves around', () => {
  const text = Array.from({ length: 40 }, (_, i) => 'Question ' + i + '?|yes|a|b|c').join('\n')
  const cards = pastedQuiz(text)
  assert.ok(cards.every(card => card.choices[card.correct] === 'yes'))
  assert.equal(new Set(cards.map(card => card.correct)).size, 4)
})

test('pasted secret words take a hint and an optional second word', () => {
  assert.deepEqual(pastedSecrets('1. Ferris wheel | At the fair | Roller coaster\n\nLlama\tAnimal'), [
    { word: 'Ferris wheel', category: 'At the fair', other: 'Roller coaster' }, { word: 'Llama', category: 'Animal' },
  ])
})
