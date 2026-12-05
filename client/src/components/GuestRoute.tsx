import { Navigate, Outlet } from 'react-router'
import { useAppSelector } from '../store/hooks'

export function GuestRoute() {
  const status = useAppSelector((state) => state.auth.status)

  if (status === 'checking') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8F9FB] px-4">
        <p role="status" className="text-sm font-medium text-slate-600">
          Checking your session…
        </p>
      </div>
    )
  }

  if (status === 'authenticated') {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
