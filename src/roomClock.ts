import type {Socket} from 'socket.io-client'
import type {Room} from './protocol'

// A room timestamp is the time it was sent, not the time a phone saw it.
// Estimate that difference from the normal connection pulse without relying
// on the phone's wall clock. No client time or offset is sent to the host.
type Sample={at:number;roundTrip:number;offset:number}
const samples=new WeakMap<Socket,Sample[]>()
const lifetime=35_000

export function resetClock(socket:Socket){
  samples.delete(socket)
}

export function sampleClock(socket:Socket, sent:number, arrived:number, server?:number){
  const roundTrip=arrived-sent
  // Older servers acknowledge without a timestamp. Discard a measurement
  // taken while a tab was suspended or the socket was still connecting.
  if(!server||!Number.isFinite(server)||roundTrip<0||roundTrip>2_000)return
  const offset=server-(sent+arrived)/2
  const recent=samples.get(socket)??[]
  samples.set(socket,[{at:arrived,roundTrip,offset},...recent].slice(0,5))
}

export function receiveRoom(socket:Socket,room:Room){
  room.receivedAt=Date.now()
  const now=performance.now()
  let closest:Sample|undefined
  // The shortest recent trip is least likely to include a queue on one leg.
  for(const sample of samples.get(socket)??[]){
    if(now-sample.at<=lifetime&&(!closest||sample.roundTrip<closest.roundTrip))closest=sample
  }
  if(!closest)return
  const inFlight=now+closest.offset-room.serverNow
  // A server clock change or stale sample must never erase a whole turn.
  if(inFlight>0&&inFlight<2_000)room.serverNow+=Math.round(inFlight)
}
