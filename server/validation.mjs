export class InvalidAction extends Error {}
// Refused for now. The same request can succeed later, so keep any saved seat.
export class TryLater extends InvalidAction {}
export function check(valid, error) {
  if (!valid) throw new InvalidAction(error)
}

export { cleanText } from '../shared/input.mjs'
