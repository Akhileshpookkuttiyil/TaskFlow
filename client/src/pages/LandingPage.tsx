import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  CalendarRange,
  Check,
  CheckCircle2,
  Folder,
  ListTodo,
  Menu,
  MessageSquare,
  Paperclip,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { DashboardPreview } from '../components/landing/DashboardPreview'
import { TaskFlowMark } from '../components/landing/LandingIcons'

interface FeatureItem {
  title: string
  description: string
  icon: LucideIcon
}

interface StepItem {
  number: string
  title: string
  description: string
  icon: LucideIcon
}

const CONTAINER_CLASS = 'mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8'

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
] as const

const HERO_HIGHLIGHTS = [
  'Projects & team roles',
  'Status tabs & due-date ranges',
  'Comments & file attachments',
] as const

const CORE_FEATURES: FeatureItem[] = [
  {
    title: 'Projects & team access',
    description:
      'Organize work into Active, On hold, and Completed projects, invite members by email, and keep owner and member access clear.',
    icon: Folder,
  },
  {
    title: 'Task tracking & priorities',
    description:
      'Assign tasks to project members, set Low, Medium, or High priority, and spot upcoming or overdue deadlines at a glance.',
    icon: ListTodo,
  },
  {
    title: 'Status tabs',
    description:
      'Switch between All, Pending, In progress, and Completed views across both your project and task lists without losing context.',
    icon: CheckCircle2,
  },
  {
    title: 'Date-range & smart filtering',
    description:
      'Filter tasks by custom From–To due-date ranges, project, priority, search term, or a one-click Assigned to me toggle.',
    icon: CalendarRange,
  },
  {
    title: 'Task file attachments',
    description:
      'Upload, download, and manage PDFs, images, spreadsheets, and documents directly inside each task detail view.',
    icon: Paperclip,
  },
  {
    title: 'Comments & activity history',
    description:
      'Coordinate updates in task comment threads and review status changes from the task timeline and workspace dashboard.',
    icon: MessageSquare,
  },
]

const WORKFLOW_STEPS: StepItem[] = [
  {
    number: '01',
    title: 'Create a project',
    description:
      'Set your project title, description, and status, then add collaborators by email so your team works from one place.',
    icon: Folder,
  },
  {
    number: '02',
    title: 'Organize & filter tasks',
    description:
      'Add tasks with assignees, priorities, and deadlines, then narrow your list with status tabs and due-date range filters.',
    icon: ListTodo,
  },
  {
    number: '03',
    title: 'Attach files & track progress',
    description:
      'Attach supporting files directly to tasks, discuss details in comments, and monitor deadlines and activity on your dashboard.',
    icon: Paperclip,
  },
]

function TaskFlowBrand({ compact = false }: { compact?: boolean }) {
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
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#F8F9FB] text-slate-900">
      {/* Sticky Navigation Header matching dashboard top bar */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-slate-200/90 bg-white">
        <div
          className={`${CONTAINER_CLASS} flex h-[64px] items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]`}
        >
          <a
            href="#home"
            className="inline-flex cursor-pointer items-center justify-self-start rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <TaskFlowBrand />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center justify-self-center gap-7 md:flex lg:gap-9"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="cursor-pointer rounded-md py-1 text-sm font-medium text-slate-600 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center justify-self-end gap-2.5 md:flex">
            <Link
              to="/login"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-slate-300/90 bg-white px-4 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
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
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 md:hidden"
          >
            {mobileNavOpen ? (
              <X aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            ) : (
              <Menu aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileNavOpen && (
          <div
            id="mobile-landing-nav"
            className="border-t border-slate-200/90 bg-white shadow-sm md:hidden"
          >
            <div className={`${CONTAINER_CLASS} py-3.5`}>
              <nav aria-label="Mobile navigation" className="flex flex-col space-y-0.5">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-200/80 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileNavOpen(false)}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-300/90 bg-white px-4 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileNavOpen(false)}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Get started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="home" className="scroll-mt-16 py-10 sm:py-14 lg:py-16">
          <div className={CONTAINER_CLASS}>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:gap-10 xl:gap-12">
              <div className="max-w-xl lg:max-w-none">
                <p className="text-xs font-semibold tracking-[0.12em] text-teal-800 uppercase">
                  Project &amp; task workspace
                </p>

                <h1 className="mt-3 text-3xl font-bold leading-[1.12] tracking-tight text-slate-900 sm:text-4xl lg:text-[2.6rem] xl:text-[2.95rem]">
                  Keep projects, tasks, and files in one clear workspace
                </h1>

                <p className="mt-4 max-w-[490px] text-[15px] leading-relaxed text-slate-600 sm:text-base">
                  Organize team projects, switch cleanly across status tabs, filter deadlines by
                  date range, and keep task discussions and attachments right where work happens.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/register"
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-teal-800 px-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    <span>Get started</span>
                    <ArrowRight aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300/90 bg-white px-5 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    Log in
                  </Link>
                </div>

                <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-slate-600">
                  {HERO_HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <Check
                        aria-hidden="true"
                        strokeWidth={2}
                        className="h-4 w-4 shrink-0 text-teal-700"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <DashboardPreview />
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Section */}
        <section
          id="features"
          className="scroll-mt-16 border-t border-slate-200/80 py-12 sm:py-16"
        >
          <div className={CONTAINER_CLASS}>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.12em] text-teal-800 uppercase">
                Capabilities
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[1.75rem]">
                Built around how your team actually tracks work
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 sm:text-[15px]">
                Every workspace view is designed to keep projects, task filters, and supporting
                files easy to find.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <article
                    key={feature.title}
                    className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700"
                    >
                      <Icon strokeWidth={1.75} className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="scroll-mt-16 border-t border-slate-200/80 bg-white py-12 sm:py-16"
        >
          <div className={CONTAINER_CLASS}>
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-[0.12em] text-teal-800 uppercase">
                How it works
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[1.75rem]">
                From project setup to completed tasks in three steps
              </h2>
            </div>

            <ol className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
              {WORKFLOW_STEPS.map((step) => {
                const Icon = step.icon
                return (
                  <li key={step.number} className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700"
                      >
                        <Icon strokeWidth={1.75} className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold tracking-[0.1em] tabular-nums text-teal-800">
                        {step.number}
                      </span>
                      <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
                    </div>
                    <h3 className="mt-3.5 text-[15px] font-semibold tracking-tight text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {step.description}
                    </p>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/90 bg-[#F8F9FB]">
        <div className={CONTAINER_CLASS}>
          <div className="flex flex-col justify-between gap-4 py-6 sm:flex-row sm:items-center">
            <div className="max-w-md">
              <TaskFlowBrand compact />
              <p className="mt-1.5 text-sm text-slate-500">
                Focused project and task management for teams that want clarity without clutter.
              </p>
            </div>

            <nav
              aria-label="Account links"
              className="flex flex-wrap items-center gap-5 text-sm font-medium"
            >
              <Link
                to="/login"
                className="cursor-pointer rounded-md text-slate-600 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="cursor-pointer rounded-md text-teal-700 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Create account
              </Link>
            </nav>
          </div>

          <div className="border-t border-slate-200/80 py-4 text-xs text-slate-500">
            &copy; {currentYear} TaskFlow. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
