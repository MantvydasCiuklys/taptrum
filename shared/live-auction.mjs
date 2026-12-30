export const minValue = 5
export const maxValue = 24
export const raises = [1,3,5]
export const availableBids = price => raises.map(by => price+by).filter(bid => bid < maxValue)

export function salePoints(id, price, buyer, value) {
  if (!buyer) return 0
  if (id === buyer) return value > price ? Math.max(1,Math.round((value-price)*100)) : 0
  return price>value ? 300 : 0
}
