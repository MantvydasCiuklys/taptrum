import { belongings } from './shelf.mjs'

/** @typedef {{item:string, price:number}} Stock */
const sections = new Map(belongings.map(({ id, pack }) => [id, pack]))

/**
 * @param {string} item
 * @returns {'travel'|'leisure'|'home'|'curios'|'snacks'}
 */
export function section(item) {
  return /** @type {any} */ (sections.get(item))
}

/** @param {Stock[]} stock */
export function shopBonus(stock) {
  const groups = new Set(stock.map(card => section(card.item)))
  if (stock.length === 3 && groups.size === 1) return 9
  return groups.size < stock.length ? 3 : 0
}

/** @param {Stock[]} stock */
export function shopValue(stock) {
  return stock.reduce((sum, card) => sum + card.price, 0) + shopBonus(stock)
}
