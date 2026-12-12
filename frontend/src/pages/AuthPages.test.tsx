import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { AUTH_STORAGE_KEY } from '../auth/context'
import { Navbar } from '../components/Navbar'
import { server } from '../test/server'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

const session = {
  token: 'login-token',
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'USER' as const,
  },
}

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="current-path">{location.pathname}</output>
}

function AuthRoutes() {
  return (
    <>
      <Navbar />
      <LocationProbe />
      <Routes>
        <Route path="/" element={<h1>Home page</h1>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Routes>
    </>
  )
}

function renderAuthRoute(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AuthRoutes />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('authentication pages', () => {
  it('shows required login validation and associates labels with inputs', async () => {
    const user = userEvent.setup()
    renderAuthRoute('/login')

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
  })

  it('validates an invalid login email', async () => {
    const user = userEvent.setup()
    renderAuthRoute('/login')

    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.type(screen.getByLabelText('Password'), 'password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
  })

  it('shows required and invalid registration field messages', async () => {
    const user = userEvent.setup()
    renderAuthRoute('/register')

    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Name'), 'Ada')
    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.type(screen.getByLabelText('Password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(
      screen.getByText('Password must be at least 8 characters'),
    ).toBeInTheDocument()
  })

  it('stores the login session and navigates to /', async () => {
    server.use(
      http.post(/\/api\/auth\/login$/, () => HttpResponse.json(session)),
    )
    const user = userEvent.setup()
    renderAuthRoute('/login')

    await user.type(screen.getByLabelText('Email'), session.user.email)
    await user.type(screen.getByLabelText('Password'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent(/^\/$/)
    })
    expect(JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) ?? 'null')).toEqual(
      session,
    )
  })

  it('displays the server message for invalid credentials', async () => {
    server.use(
      http.post(/\/api\/auth\/login$/, () =>
        HttpResponse.json(
          {
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Email or password is incorrect',
            },
          },
          { status: 401 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderAuthRoute('/login')

    await user.type(screen.getByLabelText('Email'), session.user.email)
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Email or password is incorrect')
  })

  it('disables login submission while the request is pending', async () => {
    let releaseResponse = () => {}
    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve
    })
    server.use(
      http.post(/\/api\/auth\/login$/, async () => {
        await responseGate
        return HttpResponse.json(session)
      }),
    )
    const user = userEvent.setup()
    renderAuthRoute('/login')

    await user.type(screen.getByLabelText('Email'), session.user.email)
    await user.type(screen.getByLabelText('Password'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled()
    releaseResponse()
    await screen.findByText('Home page')
  })

  it('displays the server message when the email is already taken', async () => {
    server.use(
      http.post(/\/api\/auth\/register$/, () =>
        HttpResponse.json(
          { error: { code: 'EMAIL_TAKEN', message: 'Email is already taken' } },
          { status: 409 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderAuthRoute('/register')

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Email'), session.user.email)
    await user.type(screen.getByLabelText('Password'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email is already taken',
    )
  })

  it('navigates to /login after successful registration', async () => {
    server.use(
      http.post(/\/api\/auth\/register$/, () =>
        HttpResponse.json({ user: session.user }, { status: 201 }),
      ),
    )
    const user = userEvent.setup()
    renderAuthRoute('/register')

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Email'), 'new@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct-password')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => {
      expect(screen.getByTestId('current-path')).toHaveTextContent(/^\/login$/)
    })
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('logs out from the navbar and returns to /login', async () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
    const user = userEvent.setup()
    renderAuthRoute('/')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByTestId('current-path')).toHaveTextContent('/login')
    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  })
})
