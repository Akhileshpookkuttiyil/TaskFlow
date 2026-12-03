import { useMutation } from '@tanstack/react-query'
import { Link, NavLink, Outlet } from 'react-router'
import { useToast } from '../components/Toast'
import { api, TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { setAnonymous } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSidebarOpen, toggleCompactMode, toggleSidebar } from '../store/uiSlice'

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/tasks', label: 'Tasks', end: false },
  { to: '/profile', label: 'Profile', end: false },
]

export function AppLayout() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const user = useAppSelector((state) => state.auth.user)
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen)
  const compactMode = useAppSelector((state) => state.ui.compactMode)

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      localStorage.removeItem(TOKEN_KEY)
      queryClient.clear()
      dispatch(setAnonymous())
      toast('success', 'Logged out.')
    },
  })

  return (
    <div className="flex min-h-screen bg-slate-50">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => dispatch(setSidebarOpen(false))}
          className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
          <Link
            to="/"
            onClick={() => dispatch(setSidebarOpen(false))}
            className="text-lg font-bold tracking-tight text-teal-800"
          >
            TaskFlow
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => dispatch(setSidebarOpen(false))}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => dispatch(setSidebarOpen(false))}
              className={({ isActive }) =>
                `block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
              onClick={() => dispatch(toggleSidebar())}
              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              Menu
            </button>
            <span className="text-sm font-medium text-slate-500">Workspace</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              role="switch"
              aria-checked={compactMode}
              aria-label="Compact mode"
              title="Toggle compact mode"
              onClick={() => dispatch(toggleCompactMode())}
              className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                compactMode
                  ? 'border-teal-700 bg-teal-50 text-teal-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>Compact</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                  compactMode ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    compactMode ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
            {user && (
              <Link
                to="/profile"
                className="hidden text-right sm:block hover:opacity-80"
              >
                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </Link>
            )}
            <button
              type="button"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {logoutMutation.isPending ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
