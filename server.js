// Production server: serves the built website and the chat API.
// Run "npm run build" first, then "npm start".
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'
import { createApiHandler } from './server/chat.js'
import { clientAddress, createRateLimiter } from './server/rateLimit.js'

const fromHere = (path) => fileURLToPath(new URL(path, import.meta.url))

// Locally the key comes from .env.local. A host provides real environment variables.
if (existsSync(fromHere('.env.local'))) process.loadEnvFile(fromHere('.env.local'))

if (!existsSync(fromHere('dist/index.html'))) {
  console.error('No build found. Run "npm run build" first.')
  process.exit(1)
}

const port = Number(process.env.PORT) || 3000
const trustedProxies = Number(process.env.TRUST_PROXY) || 0
const checkLimit = createRateLimiter({
  perMinute: Number(process.env.RATE_LIMIT_PER_MINUTE) || 10,
  perDay: Number(process.env.RATE_LIMIT_PER_DAY) || 500,
})

const api = createApiHandler(process.env)
const files = sirv(fromHere('dist'), { single: true })

function sendError(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: message }))
}

createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')

  if (!req.url.startsWith('/api/')) return files(req, res)

  req.url = req.url.slice('/api'.length)
  if (req.url.split('?')[0] === '/chat' && req.method === 'POST') {
    const retryAfter = checkLimit(clientAddress(req, trustedProxies))
    if (retryAfter) {
      res.setHeader('Retry-After', retryAfter)
      return sendError(res, 429, 'Too many questions right now. Please try again later.')
    }
  }

  api(req, res, () => sendError(res, 404, 'Not found.')).catch((error) => {
    console.error('Request failed:', error.message)
    res.destroy()
  })
}).listen(port, () => {
  console.log(`SportsMate is running on port ${port} (${process.env.GEMINI_API_KEY ? 'AI' : 'offline'} mode)`)
})
