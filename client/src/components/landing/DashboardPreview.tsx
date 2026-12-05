import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  Flag,
  Folder,
  LayoutDashboard,
  ListChecks,
  ListTodo,
  Paperclip,
  Plus,
  Search,
  User,
  type LucideIcon,
} from 'lucide-react'
import { TaskFlowMark } from './LandingIcons'

interface PreviewMetric {
  label: string
  value: number
  icon: LucideIcon
  highlightOverdue?: boolean
}

interface PreviewTask {
  title: string
  project: string
  attachments: number
  priority: 'High' | 'Medium' | 'Low'
  priorityBadgeClass: string
  priorityIconClass: string
  status: 'Pending' | 'In progress' | 'Completed'
  statusBadgeClass: string
  statusIconClass: string
  statusIcon: LucideIcon
  dueDate: string
  overdue?: boolean
}

const PREVIEW_METRICS: PreviewMetric[] = [
  { label: 'Projects', value: 4, icon: Folder },
  { label: 'In progress', value: 6, icon: CircleDot },
  { label: 'Completed', value: 8, icon: CheckCircle2 },
  { label: 'Overdue', value: 1, icon: AlertCircle, highlightOverdue: true },
]

const PREVIEW_TABS = ['All tasks', 'Pending', 'In progress', 'Completed'] as const

const PREVIEW_TASKS: PreviewTask[] = [
  {
    title: 'Finalize Q2 release checklist',
    project: 'Website redesign',
    attachments: 2,
    priority: 'High',
    priorityBadgeClass: 'border-rose-200/80 bg-rose-50/75 text-rose-700',
    priorityIconClass: 'text-rose-500',
    status: 'In progress',
    statusBadgeClass: 'border-sky-200/80 bg-sky-50/75 text-sky-700',
    statusIconClass: 'text-sky-600',
    statusIcon: CircleDot,
    dueDate: 'May 14',
  },
  {
    title: 'Upload onboarding specification',
    project: 'Mobile onboarding',
    attachments: 1,
    priority: 'Medium',
    priorityBadgeClass: 'border-amber-200/80 bg-amber-50/75 text-amber-700',
    priorityIconClass: 'text-amber-500',
    status: 'Pending',
    statusBadgeClass: 'border-slate-200/90 bg-slate-50 text-slate-600',
    statusIconClass: 'text-slate-400',
    statusIcon: Clock,
    dueDate: 'May 18',
  },
  {
    title: 'Confirm QA member permissions',
    project: 'Product launch',
    attachments: 3,
    priority: 'Low',
    priorityBadgeClass: 'border-slate-200/80 bg-slate-50 text-slate-600',
    priorityIconClass: 'text-slate-400',
    status: 'Completed',
    statusBadgeClass: 'border-emerald-200/80 bg-emerald-50/75 text-emerald-700',
    statusIconClass: 'text-emerald-600',
    statusIcon: CheckCircle2,
    dueDate: 'May 10',
  },
]

export function DashboardPreview() {
  return (
    <div
      className="mx-auto w-full max-w-[700px] select-none"
      aria-label="TaskFlow workspace preview showing projects, status tabs, date-range filtering, and task attachments"
      role="img"
    >
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-[#F8F9FB] shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12),0_2px_8px_-2px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col sm:flex-row">
          {/* Light workspace sidebar matching AppLayout */}
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 py-2.5 sm:w-[136px] sm:flex-col sm:items-stretch sm:border-r sm:border-b-0 sm:p-0 xl:w-[148px]">
            <div className="flex items-center gap-2 sm:h-11 sm:border-b sm:border-slate-200/90 sm:px-3">
              <TaskFlowMark className="h-[14px] w-[17px]" />
              <span className="text-[13px] font-semibold tracking-[-0.02em] text-slate-900">
                TaskFlow
              </span>
            </div>

            {/* Desktop vertical nav */}
            <div className="hidden flex-1 space-y-0.5 px-2 py-2.5 sm:block">
              <div className="flex h-7 items-center gap-2 rounded-md px-2 text-[11px] font-medium text-slate-600">
                <LayoutDashboard
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                />
                <span>Dashboard</span>
              </div>
              <div className="flex h-7 items-center gap-2 rounded-md px-2 text-[11px] font-medium text-slate-600">
                <Folder
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                />
                <span>Projects</span>
              </div>
              <div className="flex h-7 items-center gap-2 rounded-md bg-teal-50 px-2 text-[11px] font-medium text-teal-800">
                <ListTodo
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 shrink-0 text-teal-700"
                />
                <span>Tasks</span>
              </div>
            </div>

            {/* Mobile compact nav */}
            <div className="flex items-center gap-1 text-[10.5px] font-medium sm:hidden">
              <span className="rounded-md px-2 py-0.5 text-slate-500">Dashboard</span>
              <span className="rounded-md px-2 py-0.5 text-slate-500">Projects</span>
              <span className="rounded-md bg-teal-50 px-2 py-0.5 text-teal-800">Tasks</span>
            </div>

            {/* Desktop footer anchor */}
            <div className="hidden border-t border-slate-200/80 p-2 sm:block">
              <div className="flex h-7 items-center gap-2 rounded-md px-2 text-[11px] font-medium text-slate-600">
                <User
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                />
                <span>Profile</span>
              </div>
            </div>
          </div>

          {/* Main preview column */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Top workspace bar matching AppLayout */}
            <div className="flex h-11 items-center justify-between gap-2 border-b border-slate-200/90 bg-white px-3.5">
              <span className="text-[11.5px] font-medium text-slate-600">Workspace</span>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2 py-1">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-50 text-[9.5px] font-semibold tracking-tight text-teal-700 ring-1 ring-teal-200/70">
                  AR
                </span>
                <span className="text-[11px] font-medium text-slate-800">Alex Rivera</span>
              </div>
            </div>

            {/* Main canvas */}
            <div className="space-y-3 p-3 sm:p-3.5">
              {/* Header row matching ListingPageHeader */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-teal-100 bg-teal-50 text-teal-700">
                    <ListTodo aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold leading-tight tracking-tight text-slate-900">
                      Tasks
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      Manage and track tasks across your projects.
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-teal-800 px-2.5 py-1 text-[10.5px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
                  <Plus aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
                  <span>New task</span>
                </span>
              </div>

              {/* Compact summary strip matching DashboardPage */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PREVIEW_METRICS.map((metric) => {
                  const Icon = metric.icon
                  return (
                    <div
                      key={metric.label}
                      className={`min-w-0 rounded-lg border bg-white px-2.5 py-2 ${
                        metric.highlightOverdue ? 'border-red-200' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`truncate text-[10px] font-medium ${
                            metric.highlightOverdue ? 'text-red-700' : 'text-slate-500'
                          }`}
                        >
                          {metric.label}
                        </span>
                        <Icon
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className={`h-3 w-3 shrink-0 ${
                            metric.highlightOverdue ? 'text-red-500' : 'text-slate-400'
                          }`}
                        />
                      </div>
                      <p
                        className={`mt-1 text-base font-semibold leading-none tracking-tight tabular-nums ${
                          metric.highlightOverdue ? 'text-red-700' : 'text-slate-900'
                        }`}
                      >
                        {metric.value}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Listing surface matching TasksPage */}
              <div className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                {/* Status tabs */}
                <div className="flex items-center gap-3.5 overflow-x-auto border-b border-slate-200/80 px-3 text-[10.5px] font-medium">
                  {PREVIEW_TABS.map((tab, index) => (
                    <span
                      key={tab}
                      className={`relative shrink-0 whitespace-nowrap py-2 ${
                        index === 0
                          ? 'text-teal-800 after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-teal-700 after:content-[""]'
                          : 'text-slate-500'
                      }`}
                    >
                      {tab}
                    </span>
                  ))}
                </div>

                {/* Filter toolbar showing search + due-date range pill + count badge */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-100 px-3 py-2">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="inline-flex h-6 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 text-[10px] text-slate-400 sm:max-w-[148px]">
                      <Search
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="h-3 w-3 shrink-0 text-slate-400"
                      />
                      <span className="truncate">Search by title...</span>
                    </span>
                    <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-teal-200 bg-teal-50/80 px-2 text-[10px] font-medium tabular-nums text-teal-800">
                      <Calendar
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="h-3 w-3 shrink-0 text-teal-700"
                      />
                      <span>May 10 – May 24</span>
                    </span>
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-md border border-teal-100 bg-teal-50/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-teal-800">
                    3 tasks
                  </span>
                </div>

                {/* Task rows */}
                <div className="divide-y divide-slate-100">
                  {PREVIEW_TASKS.map((task) => {
                    const StatusIcon = task.statusIcon
                    return (
                      <div
                        key={task.title}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-teal-200/75 bg-teal-50 text-teal-700">
                            <ListChecks aria-hidden="true" strokeWidth={1.75} className="h-3 w-3" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11.5px] font-medium leading-snug text-slate-900">
                              {task.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Folder
                                  aria-hidden="true"
                                  strokeWidth={1.75}
                                  className="h-2.5 w-2.5 shrink-0 text-slate-400"
                                />
                                <span className="truncate">{task.project}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums text-slate-500">
                                <Paperclip
                                  aria-hidden="true"
                                  strokeWidth={1.75}
                                  className="h-2.5 w-2.5 shrink-0 text-slate-400"
                                />
                                <span>
                                  {task.attachments}{' '}
                                  {task.attachments === 1 ? 'file' : 'files'}
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`hidden items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium leading-none sm:inline-flex ${task.priorityBadgeClass}`}
                          >
                            <Flag
                              aria-hidden="true"
                              strokeWidth={1.75}
                              className={`h-2.5 w-2.5 shrink-0 ${task.priorityIconClass}`}
                            />
                            <span>{task.priority}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none ${task.statusBadgeClass}`}
                          >
                            <StatusIcon
                              aria-hidden="true"
                              strokeWidth={1.75}
                              className={`h-2.5 w-2.5 shrink-0 ${task.statusIconClass}`}
                            />
                            <span>{task.status}</span>
                          </span>
                          <span className="hidden items-center gap-1 text-[10px] tabular-nums text-slate-500 md:inline-flex">
                            <Calendar
                              aria-hidden="true"
                              strokeWidth={1.75}
                              className="h-2.5 w-2.5 shrink-0 text-slate-400"
                            />
                            <span>{task.dueDate}</span>
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
