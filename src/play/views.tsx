import {use,type ComponentType} from 'react'
import type {Socket} from 'socket.io-client'
import type {Game,Stroke} from '../protocol'
import type {Props} from '../players'
import './phone.css'
import './arcade.css'

type PlayProps=Props & {socket?:Socket;onPracticeDraw?:(picture:Stroke[])=>void}
type View={
  default:ComponentType<PlayProps>
  Result?:ComponentType<Pick<Props,'room'>>
  Extra?:ComponentType<Props>
}

async function result<T extends View>(source:Promise<T>,render:(view:T)=>View['Result']):Promise<View>{
  const view=await source
  return {default:view.default,Result:render(view)}
}

// Keep each game's board, results and styles in the same import. A QR join
// should not need every other game's renderer to be ready before round one.
const choices=()=>import('./Choices')
const perform=()=>import('./Perform')
const party=()=>import('./Party')
const views:Record<Game,()=>Promise<View>>={
  echo:()=>import('./NoEcho'),
  frame:()=>import('./FrameJob'),
  quiz:choices,
  likely:choices,
  imposter:()=>import('./Imposter'),
  draw:()=>import('./Sketch'),
  identity:()=>import('./Identity'),
  estimate:()=>import('./Estimate'),
  dilemma:()=>import('./Split'),
  timeline:()=>import('./Timeline'),
  mime:perform,
  describe:perform,
  readroom:party,
  punchline:party,
  whosaid:party,
  sync:()=>import('./Sync'),
  interval:()=>import('./Interval'),
  recall:()=>import('./Recall'),
  signal:()=>import('./Signal'),
  flip:()=>result(import('./Flip'),v=>v.FlipResult),
  relay:async()=>{
    const [board,print]=await Promise.all([import('./Relay'),import('./SketchPosters')])
    return {default:board.default,Extra:print.StoryPrint}
  },
  spotlight:async()=>{
    const board=await import('./Spotlight')
    return {default:board.default,Extra:board.MutualPicks}
  },
  taxi:()=>result(import('./Taxi'),v=>v.TaxiResult),
  poll:()=>import('./Poll'),
  soundbooth:()=>import('./SoundBooth'),
  photo:()=>import('./PhotoRound'),
  dub:()=>import('./Dub'),
  mood:()=>import('./MoodMap'),
  lift:()=>import('./LastLift'),
  wake:()=>import('./WakeRace'),
  bank:()=>import('./BankShot'),
  beacon:()=>result(import('./Beacon'),v=>v.BeaconResult),
  bags:()=>result(import('./BaggageCheck'),v=>v.BagsResult),
  bid:()=>import('./SealedBids'),
  callback:()=>import('./Callback'),
  link:()=>import('./LinkPair'),
  brain:()=>import('./SameBrain'),
  receipt:()=>import('./OddReceipt'),
  potato:()=>import('./HotPotato'),
  alibi:()=>import('./Alibi'),
  auction:()=>import('./TheAuction'),
  story:()=>import('./OneWordStory'),
  intro:()=>import('./Intro'),
  shop:()=>import('./Shop'),
  cross:()=>result(import('./Cross'),v=>v.CrossResult),
  sky:()=>result(import('./Sky'),v=>v.SkyResult),
  rank:()=>result(import('./Rank'),v=>v.RankResult),
  bill:()=>result(import('./Bill'),v=>v.BillResult),
  lens:()=>result(import('./Lens'),v=>v.LensResult),
  mosaic:()=>result(import('./Mosaic'),v=>v.MosaicResult),
  spotted:()=>result(import('./Spotted'),v=>v.SpottedResult),
  tales:()=>import('./Tales'),
  picture:()=>result(import('./SamePicture'),v=>v.PictureResult),
  shelf:()=>import('./Shelf'),
  buzzer:()=>import('./Buzzer'),
  plot:()=>result(import('./Plot'),v=>v.PlotResult),
  setlist:()=>result(import('./Setlist'),v=>v.SetlistResult),
  museum:()=>import('./Curio'),
  vault:()=>result(import('./Vault'),v=>v.VaultTotal),
  parcel:()=>import('./AfterHours'),
  atlas:()=>import('./Atlas'),
  jobs:()=>import('./Jobs'),
  press:()=>import('./Press'),
  train:()=>import('./Train'),
  table:()=>import('./Table'),
  circuit:()=>import('./Circuit'),
  edit:()=>import('./OneEdit'),
  mix:()=>import('./MissingMix'),
  market:()=>import('./Market'),
}

const prepared=new Map<Game,Promise<View>>()
const ready=new Map<Game,View>()
export function prepareGame(id:Game){
  let pending=prepared.get(id)
  if(!pending){
    pending=views[id]().then(view=>{
      ready.set(id,view)
      return view
    })
    // An unused warm-up must never interrupt the current round. Rendering
    // this view later will surface a failed import to the recovery screen.
    void pending.catch(()=>{})
    prepared.set(id,pending)
  }
  return pending
}

// React's use can suspend on a cold load. A lobby preload, or a previous
// visit to this game, lets the first render start immediately.
export function useGameView(id:Game){
  return ready.get(id)??use(prepareGame(id))
}

export function Round(props:PlayProps){
  const {default:Board}=useGameView(props.room.game)
  return <Board {...props}/>
}
