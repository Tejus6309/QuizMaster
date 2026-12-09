import { createContext, useContext } from 'react'
import { useDatabaseAuth } from './useDatabaseAuth.js'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const value = useDatabaseAuth()
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() { return useContext(AuthContext) }
