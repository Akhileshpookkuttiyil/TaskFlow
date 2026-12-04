import { Link, Outlet } from 'react-router'
import { ArrowLeftIcon } from '../components/auth/AuthIcons'
import { AuthWorkspaceGraphic } from '../components/auth/AuthWorkspaceGraphic'
import { TaskFlowMark } from '../components/landing/LandingIcons'

function AuthBrand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <TaskFlowMark className={compact ? 'h-[18px] w-[22px]' : 'h-[20px] w-[24px]'} />
      <span
        className={`font-bold tracking-[-0.025em] text-[#141923] ${
          compact ? 'text-[17px]' : 'text-[20px]'
        }`}
      >
        TaskFlow
      </span>
    </span>
  )
}

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh w-full overflow-x-clip bg-[#F8F9FB] text-[#141923] md:grid-cols-[42fr_58fr] lg:grid-cols-[45fr_55fr]">
      {/* Left branding and graphic panel (hidden on mobile) */}
      <aside
        aria-label="TaskFlow workspace overview"
        className="relative hidden overflow-hidden border-r border-[#DFE6EE] bg-[#EDF1F5] md:flex md:flex-col md:px-7 md:py-6 lg:px-11 lg:py-7 xl:px-14 xl:py-9"
      >
        {/* Restrained geometric line decorations */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 420"
          fill="none"
          className="pointer-events-none absolute -top-44 -right-40 h-[360px] w-[360px] lg:h-[420px] lg:w-[420px]"
        >
          <circle
            cx="210"
            cy="210"
            r="204"
            stroke="#B6C4D2"
            strokeOpacity="0.55"
            strokeWidth="1.1"
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 420 420"
          fill="none"
          className="pointer-events-none absolute -bottom-48 -left-44 h-[360px] w-[360px] lg:h-[420px] lg:w-[420px]"
        >
          <circle
            cx="210"
            cy="210"
            r="204"
            stroke="#B6C4D2"
            strokeOpacity="0.5"
            strokeWidth="1.1"
          />
        </svg>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-[430px] flex-col">
          {/* Clickable TaskFlow brand */}
          <div className="shrink-0">
            <Link
              to="/"
              className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82]"
            >
              <AuthBrand />
            </Link>
          </div>

          {/* Centered branding copy + compact TaskFlow workspace graphic */}
          <div className="flex flex-1 flex-col justify-center py-4 lg:py-6">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-[1.5px] w-6 bg-[#6B7A8C]/75" />
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#526071] uppercase">
                PROJECTS · TASKS · TEAMS
              </p>
            </div>

            <h2 className="mt-3 text-[1.7rem] font-bold leading-[1.12] tracking-[-0.03em] text-[#141923] lg:text-[2.05rem] xl:text-[2.25rem]">
              Make progress.
              <br />
              Together.
            </h2>

            <p className="mt-3 max-w-[370px] text-[13.5px] leading-[1.58] text-[#445160] lg:text-[14.5px]">
              Organize your work, manage tasks, and keep your team aligned.
            </p>

            <div className="mt-6 lg:mt-7">
              <AuthWorkspaceGraphic />
            </div>
          </div>
        </div>
      </aside>

      {/* Right authentication form panel */}
      <div className="flex min-h-dvh flex-col bg-[#F8F9FB] md:min-h-0">
        {/* Top navigation strip (mobile brand + subtle back link) */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E8EDF3] px-5 py-4 sm:px-6 md:border-b-0 md:px-8 md:pt-6 md:pb-0 lg:px-11 lg:pt-7 xl:px-14 xl:pt-9">
          <Link
            to="/"
            className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82] md:hidden"
          >
            <AuthBrand compact />
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md py-1 text-[13.5px] font-medium text-[#526071] transition-colors duration-150 hover:text-[#141923] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82]"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Back to home</span>
          </Link>
        </header>

        {/* Centered authentication form area */}
        <main className="flex flex-1 items-start justify-center px-5 pt-8 pb-9 sm:px-6 sm:pt-10 md:items-center md:px-10 md:py-6 lg:px-12">
          <div className="w-full max-w-[396px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
