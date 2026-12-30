// The build substitutes the exact public files and their content version.
// Never cache a navigation, a room request, profile, invite or an upload.
const prefix='taptrum-pocket-'
const cacheId=prefix+'__VERSION__'
const files=__PRECACHE__
const pages=['/','/index.html','/tv','/tv/']
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheId)
    await cache.addAll(files.map(path=>new Request(path,{credentials:'omit',cache:'reload'})))
    // Installed only after this pack is complete. A running game already
    // holds its whole deck in memory. Never reload or interrupt those tabs.
    await self.skipWaiting()
  })())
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
