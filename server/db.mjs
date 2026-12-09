import { RequestError } from './validate.mjs'

// Supabase's HTTPS Data API works in local Node and Vercel Functions.
// The secret stays server-side; no VITE_ variable may contain it.
export async function data(table, { method = 'GET', filters = {}, body, prefer } = {}) {
  const base = process.env.SUPABASE_URL?.trim()
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim()
  if (!base || !key) throw new RequestError(503, 'Configure SUPABASE_URL and SUPABASE_SECRET_KEY in Vercel, then redeploy.')
  if (key.startsWith('sb_publishable_')) throw new RequestError(503, 'Use the Supabase secret API key, not the publishable key.')
  let origin
  try {
    const parsed = new URL(base)
    if ((parsed.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(parsed.hostname)) ||
      parsed.username || parsed.password || parsed.search || parsed.hash ||
      !['', '/', '/rest/v1', '/rest/v1/'].includes(parsed.pathname)) throw new Error()
    origin = parsed.origin
  } catch {
    throw new RequestError(503, 'SUPABASE_URL must be the project URL (https://your-project.supabase.co), not the dashboard URL or database connection string.')
  }
  const url = new URL(origin + '/rest/v1/' + table)
  for (const [name, value] of Object.entries(filters)) {
    if (value !== undefined) url.searchParams.set(name, value)
  }
  let response
  try {
    response = await fetch(url, {
    method,
    headers: {
      apikey: key,
      ...(key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + key }),
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new RequestError(503, 'Could not connect to Supabase. Check the project URL and make sure the Supabase project is active.')
  }
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const code = result?.code
    if (response.status === 401 || response.status === 403 || code === '42501') {
      throw new RequestError(503, 'Supabase rejected the API key or table permissions. Check the secret key and run database/supabase.sql in your Supabase SQL Editor.')
    }
    if (code === 'PGRST205' || code === '42P01') {
      throw new RequestError(503, 'QuizMaster tables are missing in Supabase. Run database/supabase.sql in the SQL Editor of the same project.')
    }
    if (code === 'PGRST106' || code === 'PGRST002') {
      throw new RequestError(503, 'Check that the Supabase Data API is enabled and the public schema is exposed.')
    }
    if (response.status === 404) {
      throw new RequestError(503, 'Supabase Data API was not found. Verify the project URL, active project and Data API settings.')
    }
    const error = new Error('Supabase Data API request failed')
    error.code = result?.code || String(response.status)
    throw error
  }
  return result ?? []
}

// Quote textual filters in the PostgREST grammar, not just in the URL.
export const eq = value => 'eq.' + (typeof value === 'number' || typeof value === 'boolean'
  ? String(value) : '"' + String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"')

export async function first(table, filters) {
  return (await data(table, { filters: { ...filters, limit: 1 } }))[0] ?? null
}

export async function insert(table, body, filters = {}, ignore = false) {
  return data(table, { method: 'POST', body, filters,
    prefer: (ignore ? 'resolution=ignore-duplicates,' : '') + 'return=representation' })
}
export async function patch(table, filters, body) {
  return data(table, { method: 'PATCH', filters, body, prefer: 'return=representation' })
}
export async function remove(table, filters) {
  return data(table, { method: 'DELETE', filters, prefer: 'return=representation' })
}

export async function all(table, filters) {
  const output = []
  const pageSize = 100
  for (let offset = 0; ; offset += pageSize) {
    const page = await data(table, { filters: { ...filters, limit: pageSize, offset } })
    output.push(...page)
    if (page.length < pageSize) return output
  }
}