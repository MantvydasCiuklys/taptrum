import { createServer } from 'node:http'

export function privateMode(env) {
  const flag = env.RAILWAY_PRIVATE_MODE
  if (flag === undefined || flag === 'false') return false
  if (flag !== 'true' || env.VITE_CLERK_ENVIRONMENT !== 'production') {
    throw Error('RAILWAY_PRIVATE_MODE must be true or false. Only production can enable it.')
  }
  return true
}

export function privateServer() {
  return createServer((req, res) => {
    const healthy = req.method === 'GET' && req.url === '/healthz'
    res.writeHead(healthy ? 200 : 503, {'Content-Type':'application/json', 'Cache-Control':'no-store'})
    res.end(healthy ? '{"ok":true,"private":true}' : '{"error":"Unavailable"}')
  })
}
