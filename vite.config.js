import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createApiHandler } from './server/chat.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Reads .env.local. These values are used by the server only.
  const env = loadEnv(mode, process.cwd(), 'GEMINI_')
  const mountApi = (server) => {
    server.middlewares.use('/api', createApiHandler(env))
  }

  return {
    plugins: [
      react(),
      { name: 'chat-api', configureServer: mountApi, configurePreviewServer: mountApi },
    ],
  }
})
