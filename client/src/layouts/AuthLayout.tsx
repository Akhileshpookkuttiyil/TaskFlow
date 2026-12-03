import { Link, Outlet } from 'react-router'

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="mb-6 text-center">
        <Link to="/" className="text-2xl font-bold tracking-tight text-teal-800">
          TaskFlow
        </Link>
      </div>
      <main className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
        <Outlet />
      </main>
    </div>
  )
}
