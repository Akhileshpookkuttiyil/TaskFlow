import { Navigate, Outlet } from 'react-router'
import { TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { setAnonymous, setChecking } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

export function ProtectedRoute() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.auth.status)

  if (status === 'checking') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4">
        <p role="status" className="text-sm font-medium text-slate-600">
          Checking your session…
        </p>
      </div>
    )
  }

  if (status === 'unavailable') {
    const handleClearSession = () => {
      localStorage.removeItem(TOKEN_KEY)
      void queryClient.cancelQueries()
      queryClient.clear()
      dispatch(setAnonymous())
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">Session check failed</h1>
          <p role="alert" className="mt-2 text-sm text-slate-600">
            Could not verify your session. The server may be temporarily unavailable.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => dispatch(setChecking())}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={handleClearSession}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Clear session &amp; log in
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (status === 'anonymous') {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
