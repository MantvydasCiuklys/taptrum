import { isIP, isIPv6 } from 'node:net'

// A whole venue can share one address, so these allow 20 full rooms at once.
export const venue = Object.freeze({
  rooms: 20,
  screens: 40,
  connections: 400,
  actionsPerSecond: 600,
  // Per minute. Every phone asks once for its old room after a deployment.
  wrongCodes: 40,
  wrongPairings: 40,
  lostSeats: 240,
})

// Homes get a whole IPv6 /64, and devices change addresses inside it.
function household(address) {
  const ip = address.replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, '')
  if (!isIPv6(ip)) return ip
  const [left, right] = ip.split('::').map(part => part ? part.split(':') : [])
  const gap = right ? Array(Math.max(0, 8 - left.length - right.length)).fill('0') : []
  return [...left, ...gap, ...(right ?? [])].slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(':')
}

// Railway's edge sets X-Real-IP. Anywhere else a visitor could write their own.
export function clientKey({ handshake: { address, headers } }, env = process.env) {
  const forwarded = env.RAILWAY_SERVICE_ID && headers['x-real-ip']
  return household(isIP(forwarded) ? forwarded : String(address))
}

// One IPv6 customer often gets a /48, which holds 65,536 homes. Cap those together too.
const network = client => client.split(':').slice(0, 3).join(':')
export function atLimit(entries, client, limit) {
  const clients = Array.from(entries, entry => entry.client)
  return clients.filter(key => key === client).length >= limit ||
    clients.filter(key => network(key) === network(client)).length >= limit * 5
}

// Count events in fixed windows. Entries are kept in the order they expire.
export function windowLimit(limit, windowMs) {
  const clients = new Map()
  function prune() {
    for (const [key, { until }] of clients) {
      if (Date.now() < until) return
      clients.delete(key)
    }
  }
  return {
    blocked(key) {
      prune()
      return (clients.get(key)?.count ?? 0) >= limit
    },
    record(key) {
      prune()
      const { count, until } = clients.get(key) ?? { count: 0, until: Date.now() + windowMs }
      clients.set(key, { count: count + 1, until })
    },
    size: () => clients.size,
  }
}
