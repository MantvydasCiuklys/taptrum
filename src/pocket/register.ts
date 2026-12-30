// The game pack is optional. No service worker in development, on private
// embeds, or on the separate TV display. Offline support never blocks play.
export function supported(){
  return import.meta.env.PROD&&import.meta.env.VITE_TRANSPORT!=='cloud'&&window.isSecureContext&&
    window===window.top&&'serviceWorker' in navigator
}

export const dataSaver=()=>!!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
export async function stored(){
  try{return !!(supported()&&navigator.serviceWorker.controller&&await caches.match('/pocket.html'))}
  catch{return false}
}
let registration:Promise<boolean>|undefined
export async function savePack(){
  if(!supported())return false
  if(!registration)registration=(async()=>{
    try{
      const worker=await navigator.serviceWorker.register('/pocket-worker.js')
      if(!worker.active&&!worker.waiting&&worker.installing){
        const installing=worker.installing
        await new Promise<void>(resolve=>{
          function check(){
            if(installing.state==='installing')return
            installing.removeEventListener('statechange',check)
            resolve()
          }
          installing.addEventListener('statechange',check)
          check()
        })
      }
      const available=worker.active||worker.waiting
      if(!available)return false
      await navigator.serviceWorker.ready
      return !!await caches.match('/pocket.html')
    }catch{return stored()}
  })()
  const ready=await registration
  if(!ready)registration=undefined
  return ready
}
export function afterLoad(){
  if(!supported()||dataSaver())return
  function loaded(){
    if('requestIdleCallback' in window)window.requestIdleCallback(()=>void savePack(),{timeout:7000})
    else setTimeout(()=>void savePack(),1600)
  }
  if(document.readyState==='complete')loaded()
  else window.addEventListener('load',loaded,{once:true})
}
