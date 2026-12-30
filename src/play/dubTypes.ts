export type DubState = typeof import('../../shared/dubScene.mjs').pilotScene.dub & {
  startedAt?:number
  effects?:number[]
  myCue?:number
  drawing?:import('../protocol').Stroke[]
}
