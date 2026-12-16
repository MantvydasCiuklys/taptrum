// Only public Vite variables are used. Build mode alone cannot distinguish
// a Railway test build from a production release.
const dnsHost = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const developmentIssuer = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.clerk\.accounts\.dev\$$/
const reservedHost = /(?:^|\.)(?:localhost|railway\.(?:app|com|internal)|accounts\.dev|clerkstage\.dev)$/

function validOrigin(origin, stage) {
  const {hostname,protocol} = origin
  if (stage === 'development') {
    return ['http:','https:'].includes(protocol) && ['localhost','127.0.0.1','[::1]'].includes(hostname)
  }
  if (protocol !== 'https:' || !dnsHost.test(hostname) || hostname.length > 253 ||
      hostname.endsWith('.localhost')) return false
  return stage === 'test' || (!reservedHost.test(hostname) && !origin.port)
}

export function clerkOrigin(env) {
  const stage = env.VITE_CLERK_ENVIRONMENT
  if (env.VITE_ACCOUNTS_ENABLED !== 'true' || stage === undefined) return null
  if (!['development','test','production'].includes(stage)) throw Error('Invalid VITE_CLERK_ENVIRONMENT')
  const raw = env.VITE_CLERK_ALLOWED_ORIGINS
  const origin = URL.parse(raw)
  const live = stage === 'production'
  if (!origin || origin.origin !== raw || !validOrigin(origin,stage)) {
    throw Error('Set VITE_CLERK_ALLOWED_ORIGINS to one exact origin for this environment')
  }
  const key = env.VITE_CLERK_PUBLISHABLE_KEY
  const prefix = live ? 'pk_live_' : 'pk_test_'
  const encoded = key?.startsWith(prefix) && key.slice(prefix.length)
  const domain = encoded && Buffer.from(encoded,'base64url').toString('utf8')
  if (!domain || !/^[A-Za-z0-9_-]+={0,2}$/.test(encoded) ||
      Buffer.from(domain).toString('base64url') !== encoded.replace(/=+$/,'') ||
      (live ? domain !== 'clerk.' + origin.hostname + '$' : !developmentIssuer.test(domain))) {
    throw Error('Invalid VITE_CLERK_PUBLISHABLE_KEY for the selected environment and origin')
  }
  return origin.origin
}
