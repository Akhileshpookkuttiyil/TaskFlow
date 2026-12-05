import { ArrowLeft } from 'lucide-react'
import { Link, Outlet } from 'react-router'
import { AuthWorkspaceGraphic } from '../components/auth/AuthWorkspaceGraphic'
import { TaskFlowMark } from '../components/landing/LandingIcons'

function AuthBrand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <TaskFlowMark className={compact ? 'h-[17px] w-[21px]' : 'h-[18px] w-[22px]'} />
      <span
        className={`font-semibold tracking-[-0.02em] text-slate-900 ${
          compact ? 'text-[15.5px]' : 'text-[17px]'
        }`}
      >
        TaskFlow
      </span>
    </span>
  )
}

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh w-full overflow-x-clip bg-white text-slate-900 md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)]">
      {/* Left workspace overview column (visible md+, hidden on mobile so form stays above the fold) */}
      <aside
        aria-label="TaskFlow workspace overview"
        className="hidden border-r border-slate-200/90 bg-[#F8F9FB] md:flex md:flex-col md:px-7 md:py-5 lg:px-12 lg:py-6 xl:px-14"
      >
        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col">
          <div className="shrink-0">
            <Link
              to="/"
              className="inline-flex cursor-pointer items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <AuthBrand />
            </Link>
          </div>

          <div className="my-auto py-4 lg:py-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-teal-800 uppercase">
              TaskFlow workspace
            </p>

            <h2 className="mt-2 text-2xl font-bold leading-[1.16] tracking-tight text-slate-900 lg:text-[1.75rem]">
              Keep projects, tasks, and files in sync.
            </h2>

            <p className="mt-2.5 max-w-[380px] text-sm leading-relaxed text-slate-600">
              Track work across status tabs, filter deadlines by date range, and collaborate in one
              shared workspace.
            </p>

            <div className="mt-5">
              <AuthWorkspaceGraphic />
            </div>
          </div>
        </div>
      </aside>

      {/* Right full-space authentication column */}
      <div className="flex min-h-dvh flex-col bg-white md:min-h-0">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200/90 bg-white px-4 py-3.5 sm:px-6 md:border-b-0 md:px-8 md:pt-5 md:pb-0 lg:px-12 lg:pt-6">
          <Link
            to="/"
            className="inline-flex cursor-pointer items-center rounded-md py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 md:hidden"
          >
            <AuthBrand compact />
          </Link>

          <Link
            to="/"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md py-1 text-sm font-medium text-slate-600 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            <span>Back to home</span>
          </Link>
        </header>

        <main className="flex flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:pt-4 md:pb-10 lg:px-14">
          <div className="mx-auto my-auto w-full max-w-[420px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
