// Vercel function for POST /api/chat. (Other hosts use server.js instead.)
import { createApiHandler } from '../server/chat.js'
import { clientAddress, createRateLimiter } from '../server/rateLimit.js'

const handler = createApiHandler(process.env)

// Best effort only: each running copy of the function keeps its own counts.
const checkLimit = createRateLimiter({
  perMinute: Number(process.env.RATE_LIMIT_PER_MINUTE) || 10,
  perDay: Number(process.env.RATE_LIMIT_PER_DAY) || 500,
})

export default async function chat(req, res) {
  if (req.method === 'POST') {
    // Vercel sets X-Forwarded-For itself, so one proxy can be trusted.
    const retryAfter = checkLimit(clientAddress(req, 1))
    if (retryAfter) {
      res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': retryAfter })
      return res.end(JSON.stringify({ error: 'Too many questions right now. Please try again later.' }))
    }
  }
  req.url = '/chat'
  await handler(req, res)
}
