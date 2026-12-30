// A scene stays the same across replays and every screen in a room.
export function shoot(set, role, prop, entrance, prompt) {
  return { prompt, dub: { set, role, prop, entrance } }
}

// Practice needs one example, without pulling in the entire live deck.
export const pilotScene = shoot('space', 'captain', 'duck', 'float', 'The new co-pilot is a rubber duck.')
