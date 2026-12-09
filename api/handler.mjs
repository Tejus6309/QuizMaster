import { handleApi } from '../server/index.mjs'

// Vercel may pass the original URL or the rewritten URL to the Node handler.
export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost')
  if (['/api/handler', '/api/handler.mjs'].includes(url.pathname)) {
    const route = url.searchParams.get('__qm_route')
    if (route) req.url = '/api/' + route.split('/').map(part => encodeURIComponent(part)).join('/')
  }
  return handleApi(req, res)
}
