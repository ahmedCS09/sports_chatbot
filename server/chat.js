// Server side of the chatbot. The API key stays here and never reaches the browser.
import { ApiError, GoogleGenAI } from '@google/genai'
import { answerOffline } from './knowledge.js'

// Tried in order: the next one is used when a model is busy or out of quota.
// The lighter model is first because it replies much faster.
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash']
const MAX_BODY_BYTES = 200_000
const MAX_HISTORY = 20
const MAX_USER_CHARS = 2000

const SYSTEM_PROMPT = `You are SportsMate, a friendly sports information assistant in a web chat.

You help with:
- Rules of any sport
- Events and tournaments (formats, history, schedules, results)
- Player profiles
- Teams
- Training basics (warm-ups, drills, strength, endurance, recovery)
- General guidance (choosing a sport, getting started, equipment, sportsmanship)

You cannot browse the web. For anything that may have changed recently (schedules, results, rankings, transfers, records, squads, rule changes), say that your information may be out of date and suggest checking the official source. Never invent a result or a date.

Keep answers concise and easy to scan. Use short Markdown headings, lists or tables when they help. If a question is ambiguous (for example "football" could mean soccer or American football), say which one you assumed.

For training and health questions, give general guidance only. If the person describes pain, an injury or a medical condition, tell them to see a doctor or physiotherapist, and say so first if it sounds urgent.

If a question is not about sports, fitness or physical activity, say briefly that you only cover sports topics and suggest something you can help with.`

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

async function readBody(req) {
  // Some hosts (Vercel) read the body first and hand it over as req.body.
  if (req.body !== undefined) {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body
    const text = typeof raw === 'string' ? raw : JSON.stringify(raw)
    if (Buffer.byteLength(text) > MAX_BODY_BYTES) throw new Error('Request is too large.')
    return JSON.parse(text)
  }

  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('Request is too large.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

// Accept only plain user/assistant text, and keep the most recent turns.
export function cleanMessages(input) {
  if (!Array.isArray(input)) throw new Error('"messages" must be a list.')
  const messages = input
    .filter(
      (m) =>
        (m?.role === 'user' || m?.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim(),
    )
    .map((m) => ({ role: m.role, content: m.content }))
    .slice(-MAX_HISTORY)

  while (messages.length && messages[0].role !== 'user') messages.shift()

  const last = messages.at(-1)
  if (!last || last.role !== 'user') throw new Error('Send a question first.')
  if (last.content.length > MAX_USER_CHARS) {
    throw new Error(`Please keep questions under ${MAX_USER_CHARS} characters.`)
  }
  return messages
}

function friendlyError(error) {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return 'The Gemini usage limit was reached. Please wait a while and try again.'
    }
    if (error.status >= 500) {
      return 'Gemini is busy right now. Please try again in a moment.'
    }
    if ([400, 401, 403].includes(error.status)) {
      return 'Gemini rejected the request. Check GEMINI_API_KEY in .env.local and restart the server.'
    }
    return `Gemini returned an error (${error.status}). Please try again.`
  }
  return 'Could not get an answer. Check your internet connection and try again.'
}

// Streams Gemini's reply to the browser as one JSON object per line.
async function streamFromGemini(ai, models, history, send, signal) {
  const contents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))
  const today = new Date().toISOString().slice(0, 10)

  for (const [index, model] of models.entries()) {
    let sentText = false
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: `${SYSTEM_PROMPT}\n\nToday's date is ${today}.`,
          abortSignal: signal,
        },
      })

      let finishReason
      for await (const chunk of stream) {
        if (chunk.text) {
          sentText = true
          send({ type: 'text', text: chunk.text })
        }
        finishReason = chunk.candidates?.[0]?.finishReason ?? finishReason
      }

      if (finishReason === 'MAX_TOKENS') {
        send({ type: 'text', text: '\n\n*(Answer cut off. Ask me to continue.)*' })
      } else if (finishReason !== 'STOP') {
        send({ type: 'error', message: "I couldn't answer that one. Try rewording your question." })
      }
      return
    } catch (error) {
      const unavailable = error instanceof ApiError && [404, 429, 500, 503].includes(error.status)
      // Switch models only if nothing has been shown yet.
      if (!unavailable || sentText || index === models.length - 1) throw error
      console.warn(`${model} unavailable (${error.status}), trying ${models[index + 1]}`)
    }
  }
}

export function createApiHandler(env) {
  const ai = env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) : null
  const models = [...new Set([env.GEMINI_MODEL, ...MODELS].filter(Boolean))]

  return async function apiHandler(req, res, next) {
    const path = req.url.split('?')[0]

    if (path === '/status' && req.method === 'GET') {
      return sendJson(res, 200, { mode: ai ? 'ai' : 'offline' })
    }
    if (path !== '/chat') return next()
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST.' })
    // Requiring JSON stops other websites from silently posting here with a form.
    if (!req.headers['content-type']?.startsWith('application/json')) {
      return sendJson(res, 415, { error: 'Send JSON.' })
    }

    let messages
    try {
      messages = cleanMessages((await readBody(req)).messages)
    } catch (error) {
      return sendJson(res, 400, { error: error.message })
    }

    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache',
    })
    const send = (event) => res.write(`${JSON.stringify(event)}\n`)

    // Stop generating if the user presses Stop or closes the tab.
    const abort = new AbortController()
    res.on('close', () => abort.abort())

    try {
      if (ai) {
        await streamFromGemini(ai, models, messages, send, abort.signal)
      } else {
        send({ type: 'text', text: answerOffline(messages.at(-1).content) })
      }
      send({ type: 'done' })
    } catch (error) {
      if (abort.signal.aborted) return
      console.error('Chat request failed:', error.status ?? '', error.message)
      send({ type: 'error', message: friendlyError(error) })
    }
    res.end()
  }
}
