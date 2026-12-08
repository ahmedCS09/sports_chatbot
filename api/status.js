// Vercel function for GET /api/status.
import { createApiHandler } from '../server/chat.js'

const handler = createApiHandler(process.env)

export default async function status(req, res) {
  req.url = '/status'
  await handler(req, res)
}
