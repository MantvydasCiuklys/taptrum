// The game pack is optional. No service worker in development, on private
// embeds, or on the separate TV display. Offline support never blocks play.
export function supported(){
  return import.meta.env.PROD&&import.meta.env.VITE_TRANSPORT!=='cloud'&&window.isSecureContext&&
    window===window.top&&'serviceWorker' in navigator
}

export const dataSaver=()=>!!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData

function controller(){
  try{return navigator.serviceWorker.controller}
  catch{return null}
}

function check(worker:ServiceWorker,save:boolean){
  return new Promise<boolean>(resolve=>{
    const channel=new MessageChannel()
    function finish(ready:boolean){
      clearTimeout(timer)
      channel.port1.close()
      resolve(ready)
    }
    // An older tab may still have a worker without the status message.
    const timer=window.setTimeout(()=>finish(false),save?25000:2500)
    channel.port1.onmessage=event=>finish(event.data===true)
    try{worker.postMessage(save?'save-pocket':'check-pocket',[channel.port2])}
    catch{finish(false)}
  })
}

export async function stored(){
  const worker=supported()&&controller()
  return !!worker&&await check(worker,false).catch(()=>false)
}

function waitForActivation(worker:ServiceWorker){
  return new Promise<void>(resolve=>{
    function finish(){
      clearTimeout(timer)
      worker.removeEventListener('statechange',changed)
      resolve()
    }
    function changed(){
      if(worker.state==='activated'||worker.state==='redundant')finish()
    }
    const timer=window.setTimeout(finish,30000)
    worker.addEventListener('statechange',changed)
    changed()
  })
}
async function register(){
  const registration=await navigator.serviceWorker.register('/pocket-worker.js')
  const worker=registration.installing??registration.waiting
  if(worker)await waitForActivation(worker)
  return registration.active
}

let registration:Promise<ServiceWorker|null>|undefined
export async function savePack(){
  if(!supported())return false
  registration??=register().catch(controller)
  const worker=await registration
  const ready=!!worker&&await check(worker,true).catch(()=>false)
  if(!ready)registration=undefined
  return ready
}
export function afterLoad(){
  if(!supported()||dataSaver())return
  function preload(){if(!dataSaver())void savePack()}
  function loaded(){
    if('requestIdleCallback' in window)window.requestIdleCallback(preload,{timeout:7000})
    else setTimeout(preload,1600)
  }
  if(document.readyState==='complete')loaded()
  else window.addEventListener('load',loaded,{once:true})
}
