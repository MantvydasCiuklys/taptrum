import { likely } from '../content.mjs'
import { likelyExtra } from './social.mjs'
import { newHabits } from './social-night.mjs'

// Everyday habits start the best arguments, because the group has seen each
// other do them. The others are what-ifs, such as a pirate or a flying carpet.
// The numbers are positions in the deck, which only grows at the end. From
// 250 on in the original set, every card is a habit.
const deck = [...likely, ...likelyExtra]
const habits = [2, 4, 10, 11, 15, 16, 17, 22, 24, 26, 32, 36, 43, 44, 47, 48, 53, 54, 59, 61, 64, 65, 66, 68,
  75, 79, 80, 83, 89, 92, 93, 96, 99, 100, 109, 110, 113, 114, 121, 122, 125, 126, 129, 130, 132, 138, 139, 142,
  150, 154, 155, 162, 164, 170, 172, 175, 187, 188, 190, 192, 194, 197, 199, 211, 220, 223, 228, 229, 231, 233, 234, 235]

export const everydayHabits = new Set([...habits.map(i => deck[i]), ...deck.slice(250), ...newHabits])
