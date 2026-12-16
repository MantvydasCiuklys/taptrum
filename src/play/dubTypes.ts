export type DubState = (typeof import('../../shared/dub.mjs').scenes)[number]['dub'] & {
  startedAt?:number
  effects?:number[]
  drawing?:import('../protocol').Stroke[]
}
