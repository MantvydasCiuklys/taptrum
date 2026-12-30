// Each track combines a harmony, a rhythm section, and one of twelve
// independently written top lines. The two mixes use identical performances.
export const styles = [
  {name:'Night train', bpm:117, root:48, chords:[0,5,3,4], groove:0},
  {name:'Mint condition', bpm:106, root:50, chords:[5,4,0,3], groove:1},
  {name:'Postcard', bpm:126, root:53, chords:[3,4,2,5], groove:2},
  {name:'Side street', bpm:99, root:47, chords:[5,1,3,4], groove:3},
  {name:'Balcony lights', bpm:114, root:51, chords:[1,4,0,0], groove:1},
  {name:'Over easy', bpm:123, root:49, chords:[0,1,3,4], groove:0},
  {name:'Moon pool', bpm:110, root:46, chords:[3,0,5,4], groove:2},
  {name:'Neon diner', bpm:132, root:52, chords:[5,3,0,4], groove:0},
  {name:'Second coffee', bpm:102, root:48, chords:[0,2,3,1], groove:3},
  {name:'Paper lantern', bpm:121, root:53, chords:[5,1,3,0], groove:1},
  {name:'Ferry home', bpm:112, root:49, chords:[3,4,5,2], groove:2},
  {name:'After hours', bpm:105, root:52, chords:[1,4,0,5], groove:3},
]
export const mixes = Array.from({length:styles.length*12},(_,id)=>id)
export const styleFor = id=>styles[id%styles.length]
export const instruments=['Drums','Bass','Keys','Lead']
export const mixSeconds = id=>60*8/styleFor(id).bpm
export const pause = .6

// Games people play by talking, listening or making noises. Background music
// would only get in the way of those. In Hold It, a steady beat would help
// people count the seconds.
const unaccompanied = new Set(['interval', 'imposter', 'mime', 'describe', 'flip', 'callback', 'signal', 'market', 'taxi', 'train', 'table',
  'picture', 'beacon', 'tales', 'edit', 'jobs', 'plot', 'cross', 'buzzer', 'identity', 'shelf', 'link', 'rank', 'parcel'])
const audible = new Set(['mix', 'intro', 'setlist', 'dub'])

/** How the shared screen's background music should sound: 'bright' between rounds, 'soft' while people think. */
export function backdrop({ game, phase }) {
  if (phase === 'lobby') return 'bright'
  if (audible.has(game)) return phase === 'final' ? 'bright' : null
  if (phase === 'play') return unaccompanied.has(game) ? null : 'soft'
  return phase === 'final' ? 'bright' : 'soft'
}
