import { databaseRequest } from '../lib/databaseApi.js'

const databaseHistory = new Map()
const historyRequests = new Map()

export function replaceDatabaseHistory(userId, entries) {
  const bests = new Map()
  const annotated = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date)).map((entry) => {
    const previous = bests.get(entry.categoryName)
    const isPersonalBest = !previous || entry.percentage > previous.percentage
      || (entry.percentage === previous.percentage && entry.time < previous.time)
    if (isPersonalBest) bests.set(entry.categoryName, entry)
    return { ...entry, isPersonalBest, isSynced: true }
  }).reverse()
  databaseHistory.set(userId, annotated)
  window.dispatchEvent(new CustomEvent('quizmaster-results-updated', { detail: { userId } }))
  return annotated
}

export function rememberDatabaseResult(userId, entry) {
  const existing = databaseHistory.get(userId) || []
  return replaceDatabaseHistory(userId, [entry, ...existing.filter((item) => item.id !== entry.id)])
    .find((item) => item.id === entry.id)
}

async function readDatabaseHistory(userId, path = '/history', method = 'GET') {
  const request = Symbol()
  historyRequests.set(userId, request)
  const entries = await databaseRequest(path, method)
  if (historyRequests.get(userId) === request) {
    replaceDatabaseHistory(userId, entries)
  }
  return entries
}


export function getAllResults(userId = null) {
  return [...(databaseHistory.get(userId) || [])]
}

export async function refreshDatabaseHistory(user) {
  try {
    const entries = await readDatabaseHistory(user.id)
    return { success: true, remoteCount: entries.length, lastSynced: new Date() }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

export function getBestScore(categoryName = null, targetUserId = null) {
  const results = getAllResults(targetUserId)
  if (results.length === 0) return null

  const filtered =
    categoryName && categoryName !== 'all'
      ? results.filter((r) => r.categoryName?.toLowerCase() === categoryName.toLowerCase())
      : results

  if (filtered.length === 0) return null

  return filtered.reduce((best, r) => {
    if (!best) return r
    if (r.percentage > best.percentage) return r
    if (r.percentage === best.percentage && r.time < best.time) return r
    return best
  }, null)
}


export function deleteResult(id, userId) {
  return readDatabaseHistory(userId, '/history/' + encodeURIComponent(id), 'DELETE')
}
export function clearResults(userId) {
  return readDatabaseHistory(userId, '/history', 'DELETE')
}
