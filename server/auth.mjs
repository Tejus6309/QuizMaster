import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { data, eq, first, insert, patch, remove } from './db.mjs'
import { check, string } from './validate.mjs'

const derive = promisify(scrypt)
const maxAge = 7 * 24 * 60 * 60
const hash = value => createHash('sha256').update(value).digest('hex')
// A new root-scoped cookie avoids conflicts with old path-scoped cookies.
const cookieName = 'qm_session_v2'
function tokenFrom(req) {
  const header = Array.isArray(req.headers.cookie) ? req.headers.cookie.join('; ') : req.headers.cookie
  const token = header?.match(/(?:^|;\s*)qm_session_v2=([0-9a-f]{64})(?:;|$)/)?.[1]
    || req.cookies?.[cookieName]
  return typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) ? token : undefined
}

function setCookie(res, token, age) {
  const secure = process.env.VERCEL || process.env.COOKIE_SECURE === 'true' ? '; Secure' : ''
  const lifetime = age === undefined ? '' : '; Max-Age=' + age
  res.setHeader('Set-Cookie', cookieName + '=' + token + '; HttpOnly; SameSite=Lax; Path=/' + lifetime + secure)
}

export function publicLearner(row) {
  return row ? { id: 'supabase-' + row.learner_id, email: row.email,
    created_at: row.registered_on, user_metadata: { full_name: row.full_name } } : null
}

export async function currentLearner(req) {
  const token = tokenFrom(req)
  if (!token) return null
  const session = await first('qm_sessions', { token_hash: eq(hash(token)), expires_at: 'gt.' + new Date().toISOString() })
  return session ? first('qm_learners', { learner_id: eq(session.learner_id), select: 'learner_id,email,full_name,registered_on' }) : null
}

async function issue(res, row, remember = true) {
  const token = randomBytes(32).toString('hex')
  await remove('qm_sessions', { expires_at: 'lte.' + new Date().toISOString(), learner_id: eq(row.learner_id) })
  await insert('qm_sessions', { token_hash: hash(token), learner_id: row.learner_id, expires_at: new Date(Date.now() + maxAge * 1000).toISOString() })
  setCookie(res, token, remember ? maxAge : undefined)
  return { user: publicLearner(row) }
}

export async function credentials(body, res, signup) {
  const email = string(body.email, 160, 'email').toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')
  const password = body.password
  check(typeof password === 'string' && password.length >= 6 && password.length <= 128, 'Use a password of 6-128 characters.')
  if (signup) {
    const full_name = string(body.fullName, 120, 'name')
    const salt = randomBytes(16).toString('hex')
    const digest = await derive(password, salt, 64)
    let row
    try {
      [row] = await insert('qm_learners', { email, full_name, password_hash: salt + ':' + digest.toString('hex') })
    } catch (error) {
      if (error.code === '23505') check(false, 'This email is already registered.', 409)
      throw error
    }
    return issue(res, row)
  }
  const row = await first('qm_learners', { email: eq(email) })
  const [salt, expected] = row?.password_hash.split(':') ?? ['0'.repeat(32), '0'.repeat(128)]
  const actual = await derive(password, salt, 64)
  const expectedDigest = Buffer.from(expected, 'hex')
  const matches = expectedDigest.length === actual.length && timingSafeEqual(actual, expectedDigest)
  check(row && matches, 'Incorrect email or password.', 401)
  return issue(res, row, body.rememberMe !== false)
}

export async function logout(req, res) {
  const token = tokenFrom(req)
  if (token) await remove('qm_sessions', { token_hash: eq(hash(token)) })
  setCookie(res, '', 0)
  return {}
}

export async function profile(learner, body) {
  const full_name = string(body.fullName, 120, 'name')
  const [row] = await patch('qm_learners', { learner_id: eq(learner.learner_id) }, { full_name })
  check(row, 'Account not found.', 404)
  return { user: publicLearner(row) }
}

export async function health() {
  await data('qm_learners', { filters: { select: 'learner_id', limit: 1 } })
  await Promise.all(['qm_sessions','qm_questions','qm_attempts','qm_collections'].map(table =>
    data(table, { filters: { select: 'learner_id', limit: 1 } })))
  return { ok: true, database: 'supabase' }
}
