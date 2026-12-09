import { useEffect, useState } from 'react'
import { databaseRequest } from '../lib/databaseApi.js'

export function useDatabaseAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  useEffect(() => {
    let active = true
    const expireSession = () => {
      setUser(null)
      setAuthError('Your session has ended. Please sign in again.')
    }
    window.addEventListener('quizmaster-session-expired', expireSession)
    databaseRequest('/auth/me').then(({ user: current }) => {
      if (active) setUser(current)
    }).catch((error) => {
      if (active) setAuthError(error.message)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
      window.removeEventListener('quizmaster-session-expired', expireSession)
    }
  }, [])

  async function authenticate(path, payload, method = 'POST') {
    setAuthError(null)
    try {
      let { user: current } = await databaseRequest(path, method, payload)
      // A successful credential check is not enough: the browser must return the session cookie.
      if (path === '/auth/login' || path === '/auth/signup') {
        const { user: verified } = await databaseRequest('/auth/me')
        if (!verified || verified.id !== current?.id) {
          setUser(null)
          throw new Error('Could not establish your login session. Allow cookies for QuizMaster and sign in again.')
        }
        current = verified
      }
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
