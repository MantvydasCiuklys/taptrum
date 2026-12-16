export class InvalidAction extends Error {}
export function check(valid, error) {
  if (!valid) throw new InvalidAction(error)
}

export { cleanText } from '../shared/input.mjs'
