// The build substitutes the exact public files and their content version.
// Never cache a navigation, a room request, profile, invite or an upload.
const prefix='taptrum-pocket-'
const cacheId=prefix+'__VERSION__'
const files=__PRECACHE__
const pages=['/','/index.html','/tv','/tv/']
const requestFor=path=>new Request(path,{credentials:'omit',cache:'reload'})
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheId)
    await cache.addAll(files.map(requestFor))
    // Installed only after this pack is complete. A running game already
    // holds its whole deck in memory. Never reload or interrupt those tabs.
    await self.skipWaiting()
  })())
})

// An evicted file can leave the menu cached without its game code. Only
// this build knows the complete pack. Never accept files from a caller.
async function checkPack(save){
  if(!save&&!await caches.has(cacheId))return false
  const cache=await caches.open(cacheId)
  const present=new Set((await cache.keys()).map(request=>request.url))
  const missing=files.filter(path=>!present.has(self.location.origin+path))
  if(!missing.length)return true
  if(!save)return false
  await cache.addAll(missing.map(requestFor))
  return true
}
self.addEventListener('message',event=>{
  const port=event.ports[0]
  if(!port||!['check-pocket','save-pocket'].includes(event.data))return
  event.waitUntil(checkPack(event.data==='save-pocket').catch(()=>false).then(done=>port.postMessage(done)))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheId)await caches.delete(name)
    await self.clients.claim()
  })())
})

async function saved(path){
  const cache=await caches.open(cacheId)
  return cache.match(path)
}

self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||request.headers.has('Range'))return
  const {origin,pathname,search}=new URL(request.url)
  if(origin!==self.location.origin)return
  if(request.mode==='navigate'&&(pages.includes(pathname)||/^\/[A-Za-z]{4}\/?$/.test(pathname))){
    event.respondWith(fetch(request).catch(async error=>{
      const fallback=await saved('/pocket.html')
      if(fallback)return fallback
      throw error
    }))
  }else if(!search&&files.includes(pathname)){
    event.respondWith(saved(pathname).catch(()=>null).then(hit=>hit||fetch(request)))
  }
})
