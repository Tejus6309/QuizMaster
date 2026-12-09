import { useEffect, useState } from 'react'
import { databaseRequest } from '../lib/databaseApi.js'

export function useDatabaseAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  useEffect(() => {
    let active = true
    databaseRequest('/auth/me').then(({ user: current }) => {
      if (active) setUser(current)
    }).catch((error) => {
      if (active) setAuthError(error.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  async function authenticate(path, payload, method = 'POST') {
    setAuthError(null)
    try {
      const { user: current } = await databaseRequest(path, method, payload)
      setUser(current)
      return { success: true, user: current, needsConfirmation: false }
    } catch (error) {
      setAuthError(error.message)
      return { success: false, error: error.message }
    }
  }

  async function signOut() {
    try {
      await databaseRequest('/auth/logout', 'POST')
      setUser(null)
    } catch (error) {
      window.dispatchEvent(new CustomEvent('quizmaster-database-error', { detail: error.message }))
    }
  }

  return {
    user, loading, authError, setAuthError, isConfigured: true, isDemo: false,
    signIn: (payload) => authenticate('/auth/login', payload),
    signUp: (payload) => authenticate('/auth/signup', payload),
    updateProfile: (payload) => authenticate('/profile', payload, 'PATCH'),
    signOut,
  }
}
