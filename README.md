# SportsMate

A sports chatbot web app covering rules, events, player profiles, teams, training basics and general guidance. Built with React, Vite and the Gemini API.

## Run it

```bash
npm install
npm run dev
```

Open the address shown in the terminal (usually http://localhost:5173).

Past chats are listed in the sidebar. They are saved in the browser (up to 50), not on the server, so they do not follow you to another browser or device.

## Two modes

| Mode | When | What it can answer |
|---|---|---|
| Offline | No API key | A small built-in set of topics (`server/knowledge.js`) |
| AI | API key set | Any sports question, from the model's own knowledge (no live web search) |

To turn on AI mode:

1. Get a key from https://aistudio.google.com/apikey
2. Create `.env.local` in this folder containing `GEMINI_API_KEY=your-key`
3. Restart `npm run dev`

The key is read only by the server and is never sent to the browser. `.env.local` is ignored by git. Usage counts against your Gemini quota.

The models and instructions are at the top of `server/chat.js`. If the first model is busy or out of quota, the next one is used. There is no web search, so recent results and schedules may be out of date.

## Deploying

### Vercel

Vercel uses the functions in `api/` instead of `server.js`.

1. In the Vercel project, open Settings, then Environment Variables, and add `GEMINI_API_KEY`.
2. Push to GitHub, or redeploy, so the change takes effect.
3. Check that `/api/status` on your site returns `{"mode":"ai"}`.

On Vercel the rate limits below are best effort, because each running copy counts separately. For a firm limit, add a rate limit rule for `/api/chat` in Vercel's Firewall settings.

### Other hosts

Deploy this one folder as a Node web service (for example on Railway or Render). A static-only host would show the page but chat would not work.

| Setting | Value |
|---|---|
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Node version | 22.12 or newer |
| Environment variable | `GEMINI_API_KEY` |

Do not upload `.env.local`; set the key in the host's settings.

To try the production server on your computer (http://localhost:3000):

```bash
npm run build
npm start
```

### Rate limits

`server.js` limits chat requests. These optional environment variables change the limits:

| Variable | Default | Meaning |
|---|---|---|
| `RATE_LIMIT_PER_MINUTE` | 10 | Questions per visitor per minute |
| `RATE_LIMIT_PER_DAY` | 500 | Questions per day across all visitors |
| `TRUST_PROXY` | 0 | Number of proxies your host puts in front of the app |

With `TRUST_PROXY=0` behind a hosting proxy, all visitors may share one per-minute limit. Check your host's documentation for how it sets `X-Forwarded-For` before raising it; too high a number lets visitors fake their address. Counts are held in memory, so they reset on restart and are not shared between multiple instances.
