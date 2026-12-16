import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import { attachRooms } from './rooms.mjs'

const viteDev = process.argv.includes('--dev')
const port = Number(process.env.PORT ?? 3000)
const railway = Boolean(process.env.RAILWAY_SERVICE_ID)
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
// Prefer ordinary home networks to virtual adapters and container bridges.
// Re-read the list in the lobby in case the laptop has changed Wi-Fi.
function nearbyAddresses() {
  const found = []
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const entry of list ?? []) {
      if (entry.family !== 'IPv4' || entry.internal) continue
      const {address} = entry
      if (!/^(192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(address)) continue
      const virtual = /docker|br-|vbox|virtual|vmnet|tun\d|tap\d|wsl|vpn|vethernet/i.test(name)
      const wireless = /wi-?fi|wlan|wireless|^wl|^en0$/i.test(name)
      found.push({address, order: virtual ? 10 : wireless ? 0 : address.startsWith('192.168.') ? 1 : 2})
    }
  }
  return [...new Set(found.sort((a,b) => a.order-b.order).map(({address}) => 'http://'+address+':'+port))]
}
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.webm':'video/webm','.webmanifest':'application/manifest+json'}

if (!viteDev) await stat(dist+'index.html').catch(() => { throw Error('Run npm run build before starting Taptrum.') })

const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'same-origin')
  if (req.url === '/healthz') {
    res.writeHead(200, {'Content-Type':'application/json', 'Cache-Control':'no-store'})
    return res.end('{"ok":true}')
  }
  if (req.url === '/join-origin') {
    // When hosting at localhost, phones need a LAN address to reach the same server.
    const local = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(req.headers.host ?? '') &&
      /^(::ffff:)?127\.0\.0\.1$|^::1$/.test(req.socket.remoteAddress ?? '') && !req.headers['x-forwarded-host']
    const origins = local && !railway ? nearbyAddresses() : []
    const configured = process.env.JOIN_ORIGIN?.replace(/\/$/,'')
    const origin = configured || origins[0] || null
    res.setHeader('Content-Type','application/json')
    res.setHeader('Cache-Control','no-store')
    return res.end(JSON.stringify({origin, origins:configured ? [origin] : origins}))
  }
  if (vite) return vite.middlewares(req,res)
  try {
    const path = new URL(req.url,'http://localhost').pathname
    const file = resolve(dist, ['/', '/tv', '/tv/'].includes(path) ? 'index.html' : '.'+path)
    if (!file.startsWith(dist) || !(await stat(file)).isFile()) throw Error()
    res.setHeader('Content-Type',types[extname(file)] ?? 'application/octet-stream')
    res.setHeader('Cache-Control',path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache')
    createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  } catch {
    res.writeHead(404).end('Not found')
  }
})
const vite = viteDev && await (await import('vite')).createServer({
  server:{middlewareMode:true, hmr:{server}, allowedHosts:['.preview.chatgpt.site']}
})
const io = new Server(server,{serveClient:false,maxHttpBufferSize:100_000})
attachRooms(io)
server.listen(port,'0.0.0.0',()=>{
  if (railway) {
    console.log('Taptrum is listening on port '+port)
    return
  }
  console.log('\nTaptrum is ready. Open http://localhost:'+port+' on the big screen.')
  for(const address of nearbyAddresses()) console.log('Same Wi-Fi  '+address)
  console.log('Keep this window open while you play. Press Ctrl+C to stop.\n')
})
