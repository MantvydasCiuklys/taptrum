// Bundle the same UI and room engine for a Worker with a D1 database.
// The deployed module is self-contained, including fonts, artwork and shell.
import { build } from 'vite'
import { readFile, readdir, writeFile, cp, mkdir } from 'node:fs/promises'
import { extname } from 'node:path'

const htmlDir = 'build/client'
process.env.VITE_TRANSPORT = 'cloud'
await build({ build: {outDir:htmlDir,emptyOutDir:true} })
const result=await build({
  configFile:false, publicDir:false,
  build: {
    write:false, target:'es2022', minify:false,
    lib:{entry:'server/cloud.mjs',formats:['es']},
  }
})
const worker = result[0].output.find(entry=>entry.type==='chunk')
if(!worker || worker.imports.length) throw Error('Expected self-contained Worker.')
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webmanifest':'application/manifest+json','.woff':'font/woff','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webm':'video/webm'}
const files={}
for(const path of await readdir(htmlDir,{recursive:true})){
  const mime=types[extname(path)]
  if(!mime)continue
  // Windows lists nested files with backslashes, but the shell requests URLs.
  files['/'+path.replaceAll('\\','/')]=[mime,(await readFile(htmlDir+'/'+path)).toString('base64')]
}
if(!files['/index.html']) throw Error('Missing HTML shell')
const moduleText = worker.code.replace(/export\s*\{\s*(\w+)\s+as\s+default\s*\};?/,'const api = $1;')
if(!moduleText.includes('const api = ')) throw Error('Worker export missing')
await mkdir('dist/server',{recursive:true})
// A checkout can build the Worker without the private Sites project settings.
try {
  await cp('.openai','dist/.openai',{recursive:true})
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
await cp('drizzle','dist/drizzle',{recursive:true})
await writeFile('dist/server/index.js',moduleText+'\nconst assets='+JSON.stringify(files)+';\n'+`
export default {
  async fetch(request,env){
    const path = new URL(request.url).pathname
    if(path==='/api/room')return api.fetch(request,env)
    if(path==='/join-origin')return Response.json({origin:null})
    if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405})
    const file=assets[path==='/'?'/index.html':path]
    if(!file)return new Response('Not found',{status:404})
    const data=request.method==='HEAD'?null:Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0))
    return new Response(data,{headers:{
      'Content-Type':file[0],
      'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'same-origin'
    }})
  }
}
`)
