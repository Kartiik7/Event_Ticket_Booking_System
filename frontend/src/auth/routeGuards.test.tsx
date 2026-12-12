import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminRoute } from './AdminRoute'
import { AuthProvider, AUTH_STORAGE_KEY } from './AuthContext'
import { ProtectedRoute } from './ProtectedRoute'

function renderRoutes(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route
            path="/private"
            element={
              <ProtectedRoute>
                <p>Private page</p>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <p>Admin page</p>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('route guards', () => {
  it('redirects an anonymous visitor to /login', () => {
    localStorage.removeItem(AUTH_STORAGE_KEY)

    renderRoutes('/private')

    expect(screen.getByText('Login page')).toBeInTheDocument()
    expect(screen.queryByText('Private page')).not.toBeInTheDocument()
  })

  it('redirects a USER away from an admin route', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'user-token',
        user: {
          id: 'user-2',
          name: 'Grace Hopper',
          email: 'grace@example.com',
          role: 'USER',
        },
      }),
    )

    renderRoutes('/admin')

    expect(screen.getByText('Home page')).toBeInTheDocument()
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument()
  })
})
