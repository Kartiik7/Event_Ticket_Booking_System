import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import { createApiClient } from '../api/client'
import { AuthContext, AUTH_STORAGE_KEY, type AuthSession } from './context'

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const session = value as Partial<AuthSession>
  const user = session.user

  return (
    typeof session.token === 'string' &&
    typeof user === 'object' &&
    user !== null &&
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'USER' || user.role === 'ADMIN')
  )
}

function readStoredSession(): AuthSession | null {
  const storedSession = window.localStorage.getItem(AUTH_STORAGE_KEY)
  if (!storedSession) {
    return null
  }

  let parsedSession: unknown
  try {
    parsedSession = JSON.parse(storedSession) as unknown
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error
    }
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  if (!isAuthSession(parsedSession)) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }

  return parsedSession
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(readStoredSession)

  const logout = useCallback(() => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    setSession(null)
  }, [])

  const apiRequest = useMemo(
    () =>
      createApiClient({
        getToken: () => session?.token ?? null,
        onUnauthorized: logout,
      }),
    [logout, session?.token],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await apiRequest<AuthSession>('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      if (!isAuthSession(result)) {
        throw new Error('Login response did not contain a valid session')
      }

      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(result))
      setSession(result)
    },
    [apiRequest],
  )

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await apiRequest<{ user: AuthSession['user'] }>('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })
    },
    [apiRequest],
  )

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      register,
      logout,
    }),
    [login, logout, register, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
