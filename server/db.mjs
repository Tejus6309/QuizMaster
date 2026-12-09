import { RequestError } from './validate.mjs'

// Supabase's HTTPS Data API works in local Node and Vercel Functions.
// The secret stays server-side; no VITE_ variable may contain it.
export async function data(table, { method = 'GET', filters = {}, body, prefer } = {}) {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, '')
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !key) throw new RequestError(503, 'Configure SUPABASE_URL and a server-only Supabase secret key.')
  const url = new URL(base + '/rest/v1/' + table)
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
    throw new RequestError(503, 'The Supabase URL must use HTTPS.')
  }
  for (const [name, value] of Object.entries(filters)) {
    if (value !== undefined) url.searchParams.set(name, value)
  }
  const response = await fetch(url, {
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
  const result = await response.json().catch(() => null)
  if (!response.ok) {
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