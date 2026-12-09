import { create } from 'zustand'
import { databaseRequest } from '../lib/databaseApi.js'

let remoteUser = null
let queue = Promise.resolve()
const report = (error) => window.dispatchEvent(new CustomEvent('quizmaster-database-error', { detail: error.message }))

function saveDeck(set, path, method, payload) {
  const owner = remoteUser
  const operation = queue.then(async () => {
    if (!owner || owner !== remoteUser) return false
    const data = await databaseRequest(path, method, payload)
    if (owner !== remoteUser) return false
    set(data)
    return true
  }).catch((error) => {
    if (owner === remoteUser) report(error)
    return false
  })
  queue = operation
  return operation
}

function readPreferences() {
  const defaults = { source: 'local', openTdbCategory: 'all', openTdbDifficulty: 'all', openTdbAmount: 10 }
  try { return { ...defaults, ...JSON.parse(localStorage.getItem('quizmaster_preferences') || '{}') } }
  catch { return defaults }
}

export const useQuizStore = create((set, get) => ({
  studyCart: [],
  customQuestions: [],
  initUserSession: (userId) => {
    if ((userId || null) === remoteUser) return
    remoteUser = userId || null
    set({ studyCart: [], customQuestions: [] })
    if (userId) saveDeck(set, '/deck', 'GET')
  },
  addToCart: (question) => {
    if (!question?.id || get().studyCart.some(q => q.id === question.id)) return false
    return saveDeck(set, '/cart', 'POST', { question })
  },
  removeFromCart: (id) => saveDeck(set, '/cart/' + encodeURIComponent(id), 'DELETE'),
  clearCart: () => saveDeck(set, '/cart', 'DELETE'),
  isInCart: (id) => get().studyCart.some(q => q.id === id),
  addCustomQuestion: (question) => saveDeck(set, '/custom', 'POST', question),
  updateCustomQuestion: (id, fields) => saveDeck(set, '/custom/' + encodeURIComponent(id), 'PUT', fields),
  deleteCustomQuestion: (id) => saveDeck(set, '/custom/' + encodeURIComponent(id), 'DELETE'),

  // Only UI preferences use localStorage; account and quiz records use Supabase.
  apiConfig: readPreferences(),
  setQuizSource: (source) => get().setApiConfig({ source }),
  setApiConfig: (partial) => {
    const apiConfig = { ...get().apiConfig, ...partial }
    set({ apiConfig })
    try { localStorage.setItem('quizmaster_preferences', JSON.stringify(apiConfig)) }
    catch { /* storage may be unavailable */ }
  },
}))
