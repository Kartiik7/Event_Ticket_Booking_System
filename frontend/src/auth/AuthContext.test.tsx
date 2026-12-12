import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from './AuthContext'
import { AUTH_STORAGE_KEY } from './context'
import { useAuth } from './useAuth'
import { server } from '../test/server'

const session = {
  token: 'stored-token',
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'ADMIN' as const,
  },
}

function AuthControls() {
  const { user, login, logout } = useAuth()

  return (
    <div>
      <p>{user ? `${user.role} ${user.email}` : 'Signed out'}</p>
      <button onClick={() => void login('ada@example.com', 'correct-password')}>
        Log in
      </button>
      <button onClick={logout}>Log out</button>
    </div>
  )
}

function renderAuthControls() {
  return render(
    <AuthProvider>
      <AuthControls />
    </AuthProvider>,
  )
}

describe('AuthContext', () => {
  it('restores a session from localStorage', () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))

    renderAuthControls()

    expect(screen.getByText('ADMIN ada@example.com')).toBeInTheDocument()
  })

  it('clears the session from localStorage on logout', async () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
    const user = userEvent.setup()

    renderAuthControls()
    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByText('Signed out')).toBeInTheDocument()
    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })

  it('persists the session returned by login', async () => {
    server.use(
      http.post(/\/api\/auth\/login$/, () => HttpResponse.json(session)),
    )
    const user = userEvent.setup()

    renderAuthControls()
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('ADMIN ada@example.com')).toBeInTheDocument()
    expect(
      JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) ?? 'null'),
    ).toEqual(session)
  })
})
