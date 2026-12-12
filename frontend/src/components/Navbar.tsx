import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 py-3"
      >
        <Link className="text-lg font-bold tracking-tight text-slate-900" to="/">
          Evently
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link
                className="rounded-lg px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                to="/bookings"
              >
                My bookings
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  className="rounded-lg px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                  to="/admin"
                >
                  Admin
                </Link>
              )}
              <span className="hidden text-slate-600 sm:inline">{user.name}</span>
              <button
                className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                onClick={handleLogout}
                type="button"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                className="rounded-lg px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                to="/login"
              >
                Sign in
              </Link>
              <Link
                className="rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-indigo-700"
                to="/register"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
