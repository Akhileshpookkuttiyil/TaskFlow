import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { DashboardPreview } from '../components/landing/DashboardPreview'
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  CloseIcon,
  FolderIcon,
  MenuIcon,
  TaskFlowMark,
  UsersIcon,
} from '../components/landing/LandingIcons'

interface FeatureItem {
  title: string
  description: string
  icon: ReactNode
}

interface StepItem {
  number: string
  title: string
  description: string
  icon: ReactNode
}

const CONTAINER_CLASS = 'mx-auto w-full max-w-[1440px] px-[max(16px,2.25vw)]'

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
] as const

const HERO_HIGHLIGHTS = [
  'Plan and organize',
  'Track progress',
  'Work as a team',
] as const

const CORE_FEATURES: FeatureItem[] = [
  {
    title: 'Projects',
    description:
      'Keep work organized with clear projects, team members, and goals.',
    icon: <FolderIcon className="h-5 w-5" />,
  },
  {
    title: 'Tasks',
    description:
      'Turn plans into action with assignments, priorities, due dates, and status tracking.',
    icon: <CheckCircleIcon className="h-5 w-5" />,
  },
  {
    title: 'Team collaboration',
    description:
      'Keep everyone aligned through shared projects, task discussions, and activity history.',
    icon: <UsersIcon className="h-5 w-5" />,
  },
]

const WORKFLOW_STEPS: StepItem[] = [
  {
    number: '01',
    title: 'Create a project',
    description:
      'Set up a project, define its status, and invite your team members.',
    icon: <FolderIcon className="h-4 w-4 text-[#4A6B82]" />,
  },
  {
    number: '02',
    title: 'Organize and assign tasks',
    description:
      'Break work into tasks with clear assignees, priorities, and due dates.',
    icon: <CheckCircleIcon className="h-4 w-4 text-[#4A6B82]" />,
  },
  {
    number: '03',
    title: 'Collaborate and track progress',
    description:
      'Update statuses, discuss details in comments, and monitor activity history.',
    icon: <UsersIcon className="h-4 w-4 text-[#4A6B82]" />,
  },
]

function TaskFlowBrand({ compact = false }: { compact?: boolean }) {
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

export function LandingPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const mobileNavToggleRef = useRef<HTMLButtonElement>(null)
  const currentYear = new Date().getFullYear()

  useEffect(() => {
    if (!mobileNavOpen) {
      return
    }

    const desktopQuery = window.matchMedia('(min-width: 768px)')
    if (desktopQuery.matches) {
      setMobileNavOpen(false)
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && !headerRef.current?.contains(target)) {
        setMobileNavOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileNavOpen(false)
        mobileNavToggleRef.current?.focus()
      }
    }

    const handleDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileNavOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    desktopQuery.addEventListener('change', handleDesktopChange)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      desktopQuery.removeEventListener('change', handleDesktopChange)
    }
  }, [mobileNavOpen])

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[#F8F9FB] text-[#141923]">
      {/* Subtle lower-left geometric arc matching reference */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 420"
        fill="none"
        className="pointer-events-none absolute top-[300px] -left-[220px] hidden h-[400px] w-[400px] lg:block"
      >
        <circle
          cx="210"
          cy="210"
          r="204"
          stroke="#CBD5E1"
          strokeOpacity="0.65"
          strokeWidth="1.1"
        />
      </svg>

      {/* Navigation Header */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-[#E8EDF3] bg-[#F8F9FB]">
        <div
          className={`${CONTAINER_CLASS} flex h-[68px] items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]`}
        >
          <a
            href="#home"
            className="justify-self-start rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82]"
          >
            <TaskFlowBrand />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-self-center gap-6 md:flex lg:gap-9"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-md py-1 text-[14.5px] font-medium text-[#2E3846] transition-colors hover:text-[#4A6B82] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center justify-self-end gap-2.5 md:flex">
            <Link
              to="/login"
              className="rounded-[9px] border border-[#8A97A6]/80 bg-white/85 px-4 py-2 text-[14px] font-medium text-[#18202A] transition-colors hover:border-[#4A6B82] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82]"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-[9px] bg-[#4A6B82] px-4 py-2 text-[14px] font-medium text-white shadow-xs transition-colors hover:bg-[#3E5C71] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82]"
            >
              Get started
            </Link>
          </div>

          <button
            ref={mobileNavToggleRef}
            type="button"
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-landing-nav"
            onClick={() => setMobileNavOpen((open) => !open)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4DCE6] bg-white text-[#24303D] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82] md:hidden"
          >
            {mobileNavOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>

        {/* Compact Mobile Navigation */}
        {mobileNavOpen && (
          <div
            id="mobile-landing-nav"
            className="border-t border-[#E6EBF1] bg-[#F8F9FB] shadow-sm md:hidden"
          >
            <div className={`${CONTAINER_CLASS} py-3.5`}>
              <nav aria-label="Mobile navigation" className="flex flex-col space-y-0.5">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-lg px-3 py-2 text-[14.5px] font-medium text-[#2E3846] transition-colors hover:bg-[#EEF2F6] hover:text-[#141923] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82]"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#E6EBF1] pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-[9px] border border-[#8A97A6]/80 bg-white px-4 py-2 text-center text-[14px] font-medium text-[#18202A] transition-colors hover:border-[#4A6B82] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82]"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-[9px] bg-[#4A6B82] px-4 py-2 text-center text-[14px] font-medium text-white shadow-xs transition-colors hover:bg-[#3E5C71] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82]"
                >
                  Get started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section (~42% text / ~58% dashboard preview on desktop) */}
        <section
          id="home"
          className="relative scroll-mt-16 pt-5 pb-6 sm:pt-6 sm:pb-7 lg:pt-7 lg:pb-8"
        >
          <div className={CONTAINER_CLASS}>
            <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-8 xl:gap-10">
              {/* Left column */}
              <div className="max-w-xl lg:max-w-none">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-[1.5px] w-7 bg-[#6B7A8C]/75" />
                  <p className="text-[11px] font-semibold tracking-[0.16em] text-[#526071] uppercase sm:text-[12px]">
                    PROJECTS · TASKS · TEAMS
                  </p>
                </div>

                <h1 className="mt-3 text-[2.2rem] font-bold leading-[1.08] tracking-[-0.032em] text-[#141923] sm:text-[2.75rem] lg:text-[2.9rem] xl:text-[3.45rem]">
                  Turn work into{' '}
                  <br className="hidden sm:inline" />
                  steady progress
                </h1>

                <p className="mt-3.5 max-w-[460px] text-[15px] leading-[1.58] text-[#3F4A59] sm:text-[16px] xl:text-[17px]">
                  TaskFlow helps you plan projects, manage tasks, and work together—so your team
                  can do more with less friction.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to="/login"
                    className="rounded-[9px] border border-[#8492A3]/80 bg-white/85 px-6 py-2.5 text-[14.5px] font-medium text-[#18202A] transition-colors hover:border-[#4A6B82] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82] sm:px-7 sm:py-3 sm:text-[15px]"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-[9px] bg-[#4A6B82] px-6 py-2.5 text-[14.5px] font-medium text-white shadow-xs transition-colors hover:bg-[#3E5C71] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82] sm:px-7 sm:py-3 sm:text-[15px]"
                  >
                    <span>Get started</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>

                <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-[#465363] sm:text-[13.5px]">
                  {HERO_HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <CheckIcon className="h-4 w-4 text-[#4A6B82]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right column: Dashboard preview */}
              <div>
                <DashboardPreview />
              </div>
            </div>
          </div>
        </section>

        {/* Core Features Section */}
        <section
          id="features"
          className="relative scroll-mt-16 pt-2 pb-9 sm:pt-3 sm:pb-10 lg:pt-3 lg:pb-12"
        >
          <div className={CONTAINER_CLASS}>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#556375] uppercase sm:text-[12px]">
                CORE CAPABILITIES
              </p>
              <h2 className="mt-1.5 text-[1.55rem] font-bold tracking-[-0.025em] text-[#141923] sm:text-[1.9rem] xl:text-[2.15rem]">
                Everything you need to keep work moving
              </h2>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-5 md:grid-cols-3 lg:gap-5">
              {CORE_FEATURES.map((feature) => (
                <article
                  key={feature.title}
                  className="flex items-start gap-4 rounded-2xl border border-[#E2E8F0] bg-white/95 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2F6] text-[#1D2632]">
                    {feature.icon}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[16.5px] font-bold tracking-[-0.015em] text-[#141923]">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-[1.55] text-[#4B5563]">
                      {feature.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="scroll-mt-16 border-t border-[#E6EBF1] py-9 sm:py-10 lg:py-12"
        >
          <div className={CONTAINER_CLASS}>
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#556375] uppercase sm:text-[12px]">
                HOW IT WORKS
              </p>
              <h2 className="mt-1.5 text-[1.45rem] font-bold tracking-[-0.025em] text-[#141923] sm:text-[1.75rem]">
                A straightforward workflow from start to finish
              </h2>
            </div>

            <ol className="mt-6 grid grid-cols-1 gap-6 sm:mt-7 md:grid-cols-3 md:gap-8 lg:gap-10">
              {WORKFLOW_STEPS.map((step) => (
                <li key={step.number} className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    {step.icon}
                    <span className="text-[12.5px] font-semibold tracking-[0.12em] tabular-nums text-[#4A6B82]">
                      {step.number}
                    </span>
                    <span aria-hidden="true" className="h-px flex-1 bg-[#DCE3EC]" />
                  </div>
                  <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.015em] text-[#141923]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-[1.55] text-[#4B5563]">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E4E9F0] bg-[#F4F6F9]/75">
        <div className={CONTAINER_CLASS}>
          <div className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center sm:py-6">
            <div className="max-w-md">
              <TaskFlowBrand compact />
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#526071]">
                Focused project and task management for teams that want clarity without clutter.
              </p>
            </div>

            <nav
              aria-label="Account links"
              className="flex flex-wrap items-center gap-5 text-[14px] font-medium"
            >
              <Link
                to="/login"
                className="rounded-md text-[#2E3846] transition-colors hover:text-[#4A6B82] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82]"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md text-[#4A6B82] transition-colors hover:text-[#354F61] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A6B82]"
              >
                Create an account
              </Link>
            </nav>
          </div>

          <div className="border-t border-[#E4E9F0] py-3.5 text-[12.5px] text-[#64748B]">
            &copy; {currentYear} TaskFlow. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
