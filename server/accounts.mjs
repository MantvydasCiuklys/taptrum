import { createRemoteJWKSet, jwtVerify } from 'jose'
import { InvalidAction } from './validation.mjs'

// Clerk couldn't be reached. That says nothing about the host's session.
const outages = new Set(['ERR_JOSE_GENERIC', 'ERR_JWKS_TIMEOUT', 'ERR_JWKS_INVALID'])

// The public key names the Clerk instance, and Clerk publishes what is needed
// to check its sessions. No secret key ever reaches this server.
export function accountIssuer(env) {
  if (env.VITE_ACCOUNTS_ENABLED !== 'true') return null
  const encoded = /^pk_(?:test|live)_([A-Za-z0-9_-]+={0,2})$/.exec(env.VITE_CLERK_PUBLISHABLE_KEY ?? '')?.[1]
  const domain = encoded && Buffer.from(encoded, 'base64url').toString('utf8')
  return domain && /^[a-z0-9.-]+\$$/.test(domain) ? 'https://' + domain.slice(0, -1) : null
}

export function accountCheck(env, keys) {
  const issuer = accountIssuer(env)
  if (!issuer) return null
  keys ??= createRemoteJWKSet(new URL('/.well-known/jwks.json', issuer))
  const origin = env.VITE_CLERK_ALLOWED_ORIGINS
  return async token => {
    let claims
    try {
      ({ payload: claims } = await jwtVerify(token, keys, {
        issuer, algorithms: ['RS256'], requiredClaims: ['sub', 'exp'], clockTolerance: 5,
      }))
    } catch (error) {
      if (!error?.code?.startsWith('ERR_J') || outages.has(error.code)) throw error
      throw new InvalidAction('Sign in again to use saved groups.')
    }
    if ((origin && claims.azp !== undefined && claims.azp !== origin) || claims.sts === 'pending') {
      throw new InvalidAction('Sign in again to use saved groups.')
    }
    return claims.sub
  }
}
