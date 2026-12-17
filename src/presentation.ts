// Some browsers expose an external display as a second browsing context.
// Only the short-lived pairing code ever goes through this channel.
export type DisplayConnection = EventTarget & {
  state:string
  send:(message:string)=>void
  terminate:()=>void
}
type Request = {
  start:()=>Promise<DisplayConnection>
  getAvailability:()=>Promise<EventTarget & {value:boolean}>
}
type Receiver = {
  connectionList:Promise<EventTarget & {connections:DisplayConnection[]}>
}

export function displayRequest(){
  try{
    const Presentation=(window as Window & {PresentationRequest?:new(url:string)=>Request}).PresentationRequest
    if(Presentation&&window.isSecureContext)return new Presentation(location.origin+'/tv')
  }catch{ /* The browser or embedding page can block presentations. */ }
}

// A laptop can cast a dedicated tab without sharing the host's private
// screen. Each opener listens only on its own random, same-origin channel.
export function tvChannel(){
  if(!('BroadcastChannel' in window))return ''
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}

function shareWithOpener(code:string){
  const name=location.hash.match(/^#display=([a-f0-9]{32})$/)?.[1]
  if(!name||!('BroadcastChannel' in window))return
  try{
    const channel=new BroadcastChannel(name)
    channel.postMessage(code)
    channel.close()
  }catch{ /* The digits still work if storage is blocked. */ }
}

export function sendTvCode(code:string){
  shareWithOpener(code)
  const receiver=(navigator as Navigator & {presentation?:{receiver?:Receiver}}).presentation?.receiver
  if(!receiver||!code)return
  let done=false
  const cleanup:(()=>void)[]=[]
  function connect(connection:DisplayConnection){
    const send=()=>{
      if(connection.state==='connected')connection.send('taptrum:'+code)
    }
    const requested=(e:Event)=>{if((e as MessageEvent).data==='taptrum?')send()}
    connection.addEventListener('connect',send)
    connection.addEventListener('message',requested)
    cleanup.push(()=>{
      connection.removeEventListener('connect',send)
      connection.removeEventListener('message',requested)
    })
    send()
  }
  receiver.connectionList.then(list=>{
    if(done)return
    list.connections.forEach(connect)
    const onAvailable=(event:Event)=>connect((event as Event & {connection:DisplayConnection}).connection)
    list.addEventListener('connectionavailable',onAvailable)
    cleanup.push(()=>list.removeEventListener('connectionavailable',onAvailable))
  }).catch(()=>{})
  return ()=>{done=true;cleanup.forEach(fn=>fn())}
}
