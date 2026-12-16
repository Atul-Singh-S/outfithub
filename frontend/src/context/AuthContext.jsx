import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext()
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!localStorage.getItem('token'))

  // Keep the user logged in across reloads until they log out.
  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api.get('/auth/me')
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener('auth:expired', logout)
    return () => window.removeEventListener('auth:expired', logout)
  }, [logout])

  const authenticate = async (path, body) => {
    const { data } = await api.post(path, body)
    localStorage.setItem('token', data.access_token)
    setUser(data.user)
    return data.user
  }

  const login = (email, password) => authenticate('/auth/login', { email, password })
  const signup = (name, email, password) => authenticate('/auth/signup', { name, email, password })

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>{children}</AuthContext.Provider>
  )
}
