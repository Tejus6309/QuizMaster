import { createContext, useContext } from 'react'
import { useMysqlAuth } from './useMysqlAuth.js'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const value = useMysqlAuth()
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() { return useContext(AuthContext) }
