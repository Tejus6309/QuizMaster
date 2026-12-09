import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { pool, one, rows } from './db.mjs'
import { check, string } from './validate.mjs'

const derive = promisify(scrypt)
const maxAge = 7 * 24 * 60 * 60
const cookie = 'qm_session'
const hash = (value) => createHash('sha256').update(value).digest('hex')
const tokenFrom = (req) => req.headers.cookie?.match(/(?:^|;\s*)qm_session=([0-9a-f]{64})(?:;|$)/)?.[1]

function setCookie(res, token, age) {
  const secure = process.env.COOKIE_SECURE === 'true' ? '; Secure' : ''
  const lifetime = age === undefined ? '' : `; Max-Age=${age}`
  res.setHeader('Set-Cookie', `${cookie}=${token}; HttpOnly; SameSite=Lax; Path=/api${lifetime}${secure}`)
}

function format(row) {
  if (!row) return null
  return {
    id: `mysql-${row.learner_id}`,
    email: row.email,
    created_at: row.registered_on,
    user_metadata: { full_name: row.full_name },
  }
}

export async function currentLearner(req) {
  const token = tokenFrom(req)
  if (!token) return null
  return one(pool, `SELECT l.learner_id, l.full_name, l.email, l.registered_on
    FROM Auth_Session s JOIN Learner l USING (learner_id)
    WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()`, [hash(token)])
}

export const publicLearner = format

async function issue(res, row, remember = true) {
  const token = randomBytes(32).toString('hex')
  await rows(pool, 'DELETE FROM Auth_Session WHERE expires_at <= UTC_TIMESTAMP()')
  await rows(pool, 'INSERT INTO Auth_Session VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))', [hash(token), row.learner_id])
  setCookie(res, token, remember ? maxAge : undefined)
  return { user: format(row) }
}

export async function credentials(body, res, signup) {
  const email = string(body.email, 160, 'email').toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')
  const password = body.password
  check(typeof password === 'string' && password.length >= 6 && password.length <= 128, 'Use a password of 6–128 characters.')
  if (signup) {
    const name = string(body.fullName, 120, 'name')
    const salt = randomBytes(16).toString('hex')
    const digest = await derive(password, salt, 64)
    let result
    try {
      result = await rows(pool, 'INSERT INTO Learner (full_name,email,registered_on,password_hash) VALUES (?,?,UTC_DATE(),?)',
        [name, email, `${salt}:${digest.toString('hex')}`])
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') check(false, 'This email is already registered.', 409)
      throw error
    }
    return issue(res, await one(pool, 'SELECT learner_id, full_name, email, registered_on FROM Learner WHERE learner_id=?',
      [result.insertId]))
  }
  const row = await one(pool, 'SELECT * FROM Learner WHERE email=?', [email])
  const [salt, expected] = row?.password_hash.split(':') ?? ['0'.repeat(32), '0'.repeat(128)]
  const actual = await derive(password, salt, 64)
  const expectedDigest = Buffer.from(expected, 'hex')
  const matches = expectedDigest.length === actual.length && timingSafeEqual(actual, expectedDigest)
  check(row && matches, 'Incorrect email or password.', 401)
  return issue(res, row, body.rememberMe !== false)
}

export async function logout(req, res) {
  const token = tokenFrom(req)
  if (token) await rows(pool, 'DELETE FROM Auth_Session WHERE token_hash = ?', [hash(token)])
  setCookie(res, '', 0)
  return {}
}

export async function profile(learner, body) {
  const full_name = string(body.fullName, 120, 'name')
  await rows(pool, 'UPDATE Learner SET full_name=? WHERE learner_id=?', [full_name, learner.learner_id])
  return { user: format({ ...learner, full_name }) }
}
