import { createContext, useContext, useMemo, useState } from 'react'
import api from '../services/api'
const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('pft_token'))
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pft_user') || 'null') } catch { return null }
  })
  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('pft_token', data.token); localStorage.setItem('pft_user', JSON.stringify(data.user))
    setToken(data.token); setUser(data.user)
  }
  const register = async (fullName, email, password) => {
    const { data } = await api.post('/auth/register', { fullName, email, password })
    localStorage.setItem('pft_token', data.token); localStorage.setItem('pft_user', JSON.stringify(data.user))
    setToken(data.token); setUser(data.user)
  }
  const logout = () => { localStorage.removeItem('pft_token'); localStorage.removeItem('pft_user'); setToken(null); setUser(null) }
  const value = useMemo(() => ({ token, user, login, register, logout }), [token, user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
