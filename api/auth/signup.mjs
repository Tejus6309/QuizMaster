import { handleApi } from '../../server/index.mjs'

// Direct Vercel function: avoids routing the session response through the API rewrite.
export default function handler(req, res) {
  req.url = '/api/auth/signup'
  return handleApi(req, res)
}
