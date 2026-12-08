// In-memory rate limits for the public server. Counts reset when it restarts.
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

export function createRateLimiter({ perMinute, perDay, now = Date.now }) {
  const visitors = new Map() // address -> { count, resetAt }
  let total = { count: 0, resetAt: 0 }

  // Returns 0 if the request is allowed, otherwise the seconds to wait.
  return function check(address) {
    const time = now()
    const wait = (window) => Math.ceil((window.resetAt - time) / 1000)

    if (time >= total.resetAt) total = { count: 0, resetAt: time + DAY }
    if (total.count >= perDay) return wait(total)

    let visitor = visitors.get(address)
    if (!visitor || time >= visitor.resetAt) {
      // Forget expired visitors so the map cannot grow forever.
      if (visitors.size >= 10_000) {
        for (const [key, value] of visitors) {
          if (time >= value.resetAt) visitors.delete(key)
        }
      }
      visitor = { count: 0, resetAt: time + MINUTE }
      visitors.set(address, visitor)
    }
    if (visitor.count >= perMinute) return wait(visitor)

    visitor.count++
    total.count++
    return 0
  }
}

// Behind a hosting proxy the visitor's address is in X-Forwarded-For. Each proxy
// appends to the end, so only the last `trustedProxies` entries can be believed.
export function clientAddress(req, trustedProxies) {
  if (trustedProxies > 0) {
    const forwarded = (req.headers['x-forwarded-for'] ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    const address = forwarded.at(-trustedProxies)
    if (address) return address
  }
  return req.socket.remoteAddress
}
