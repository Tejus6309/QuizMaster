import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Vite serves React and the Supabase API on the same port.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_ORIGIN', 'COOKIE_SECURE']) {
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
      name: 'quizmaster-supabase',
      configureServer: attachApi,
      configurePreviewServer: attachApi,
    }],
  }
})
