import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Vite serves React and the MySQL API on the same port.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'APP_ORIGIN', 'COOKIE_SECURE']) {
    if (env[key] !== undefined) process.env[key] = env[key]
  }

  async function attachApi(server) {
    const { handleApi } = await import('./server/index.mjs')
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/api/')) return handleApi(req, res)
      next()
    })
  }

  return {
    plugins: [react(), {
      name: 'quizmaster-mysql',
      configureServer: attachApi,
      configurePreviewServer: attachApi,
    }],
  }
})
