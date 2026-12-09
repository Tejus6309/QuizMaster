import { credentials, currentLearner, logout, profile, publicLearner, health, sessionState } from './auth.mjs'
import { collections } from './collections.mjs'
import { bookmark, customQuestion, deck, removeBookmark } from './catalog.mjs'
import { abandon, finishAttempt, history, removeHistory, startAttempt } from './attempts.mjs'
import { check, RequestError } from './validate.mjs'

const allowedOrigin = process.env.APP_ORIGIN

async function body(req) {
  check(req.headers['content-type']?.split(';')[0] === 'application/json', 'Send a JSON request.', 415)
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= 2 * 1024 * 1024, 'Request is too large.', 413)
    chunks.push(chunk)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks))
    check(value && typeof value === 'object' && !Array.isArray(value), 'Send a JSON object.')
    return value
  } catch {
    throw new RequestError(400, 'Invalid JSON request.')
  }
}

async function dispatch(req, res) {
  const [api, resource, entry, action, ...extra] = new URL(req.url, 'http://localhost').pathname.split('/').filter(Boolean)
  check(api === 'api' && extra.length === 0, 'Endpoint not found.', 404)
  const method = req.method
  const origin = req.headers.origin
  if (origin && method !== 'GET') {
    const parsed = new URL(origin)
    check(origin === allowedOrigin || (!allowedOrigin &&
      (parsed.host === req.headers.host || req.headers['sec-fetch-site'] === 'same-origin')),
      'This request came from a different site.', 403)
  }
  if (resource === 'health' && !entry && method === 'GET') {
    return health()
  }
  if (resource === 'auth' && !action) {
    if (entry === 'login' && method === 'POST') return credentials(await body(req), res, false)
    if (entry === 'signup' && method === 'POST') return credentials(await body(req), res, true)
    if (entry === 'logout' && method === 'POST') return logout(req, res)
    if (entry === 'me' && method === 'GET') {
      const { learner, status } = await sessionState(req)
      return { user: publicLearner(learner), sessionStatus: status }
    }
  }
  const learner = await currentLearner(req)
  check(learner, 'Sign in to continue.', 401)
  const uid = learner.learner_id
  if (resource === 'profile' && !entry && method === 'PATCH') return profile(learner, await body(req))
  if (resource === 'deck' && !entry && method === 'GET') return deck(uid)
  if (resource === 'collections' && !action) {
    if (!entry && method === 'GET') return collections(uid, method)
    if (!entry && method === 'POST') return collections(uid, method, null, await body(req))
    if (entry && method === 'PUT') return collections(uid, method, entry, await body(req))
    if (entry && method === 'DELETE') return collections(uid, method, entry)
  }
  if (resource === 'cart' && !action) {
    if (!entry && method === 'POST') return bookmark(uid, (await body(req)).question)
    if (method === 'DELETE') return removeBookmark(uid, entry && decodeURIComponent(entry))
  }
  if (resource === 'custom' && !action) {
    if (!entry && method === 'POST') return customQuestion(uid, method, null, await body(req))
    if (entry && method === 'PUT') return customQuestion(uid, method, decodeURIComponent(entry), await body(req))
    if (entry && method === 'DELETE') return customQuestion(uid, method, decodeURIComponent(entry))
  }
  if (resource === 'attempts') {
    if (!entry && method === 'POST') return startAttempt(uid, await body(req))
    if (entry && action === 'submit' && method === 'POST') return finishAttempt(uid, entry, await body(req))
    if (entry && action === 'abandon' && method === 'POST') {
      await abandon(uid, entry)
      return {}
    }
  }
  if (resource === 'history' && !action) {
    if (!entry && method === 'GET') return history(uid)
    if (method === 'DELETE') return removeHistory(uid, entry)
  }
  throw new RequestError(404, 'Endpoint not found.')
}

export async function handleApi(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  try {
    res.end(JSON.stringify(await dispatch(req, res)))
  } catch (error) {
    if (!(error instanceof RequestError)) console.error('QuizMaster API:', error.code ?? error.message)
    res.statusCode = error.status ?? 503
    res.end(JSON.stringify({ error: error.status ? error.message : 'The database service is unavailable. Try again.' }))
  }
}
