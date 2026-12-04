import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  Folder,
  FolderClosed,
  ListTodo,
  MessageSquare,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { UpcomingDeadlinesCard } from '../components/UpcomingDeadlinesCard'
import { apiError } from '../lib/api'
import {
  dashboardKey,
  formatDashboardDueDate,
  getDashboard,
  isDashboardTaskOverdue,
  shouldRetryDashboard,
  type DashboardCounts,
} from '../lib/dashboard'
import {
  listKey as projectListKey,
  listProjects,
  projectStatusBadgeClass,
  statuses as projectStatuses,
  type Project,
} from '../lib/projects'
import {
  formatCommentTimestamp,
  priorityBadgeClass,
  statusBadgeClass,
  taskPriorities,
  taskStatuses,
} from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

const MAX_ASSIGNED_PREVIEW = 5
const MAX_UPCOMING_DEADLINES = 5
const MAX_RECENT_ACTIVITY = 10
const MAX_PROJECTS_PREVIEW = 5

interface SummaryMetric {
  key: keyof DashboardCounts
  label: string
  icon: LucideIcon
  highlightWhenPositive?: boolean
}

const SUMMARY_METRICS: SummaryMetric[] = [
  { key: 'projects', label: 'Projects', icon: Folder },
  { key: 'tasks', label: 'Total tasks', icon: ListTodo },
  { key: 'pending', label: 'Pending', icon: Clock },
  { key: 'inProgress', label: 'In progress', icon: CircleDot },
  { key: 'completed', label: 'Completed', icon: CheckCircle2 },
  { key: 'overdue', label: 'Overdue', icon: AlertCircle, highlightWhenPositive: true },
  { key: 'assignedToMe', label: 'Assigned to me', icon: UserCheck },
]

const updatedDateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

function formatProjectUpdatedAt(updatedAt?: string): string {
  if (!updatedAt) {
    return '—'
  }
  const parsed = new Date(updatedAt)
  if (Number.isNaN(parsed.getTime())) {
    return '—'
  }
  return updatedDateFormatter.format(parsed)
}

function getProjectMemberCount(project: Project): number {
  const ownerCount = project.owner ? 1 : 0
  const memberCount = Array.isArray(project.members) ? project.members.length : 0
  return ownerCount + memberCount
}

export function DashboardPage() {
  const compactMode = useAppSelector((state) => state.ui.compactMode)

  const dashboardQuery = useQuery({
    queryKey: dashboardKey,
    queryFn: ({ signal }) => getDashboard(signal),
    retry: shouldRetryDashboard,
  })

  const dashboard = dashboardQuery.data
  const counts = dashboard?.counts
  const hasProjects = Boolean(counts && counts.projects > 0)

  const projectsQuery = useQuery({
    queryKey: [...projectListKey, 1, '', ''],
    queryFn: ({ signal }) => listProjects(1, '', '', signal),
    enabled: hasProjects,
    retry: shouldRetryDashboard,
  })

  const assignedTasks = dashboard?.assignedTasks.slice(0, MAX_ASSIGNED_PREVIEW) ?? []
  const upcomingDeadlines = dashboard?.upcomingDeadlines.slice(0, MAX_UPCOMING_DEADLINES) ?? []
  const recentActivity = dashboard?.recentActivity.slice(0, MAX_RECENT_ACTIVITY) ?? []
  const projectsList = projectsQuery.data
  const previewProjects = projectsList?.projects.slice(0, MAX_PROJECTS_PREVIEW) ?? []
  const totalProjects = projectsList?.total ?? counts?.projects ?? 0

  return (
    <div className={`mx-auto w-full max-w-[1280px] ${compactMode ? 'space-y-4' : 'space-y-5'}`}>
      <header className="space-y-0.5">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="text-sm text-slate-500">
          Track your accessible projects, assigned tasks, and recent workspace activity.
        </p>
      </header>

      {dashboardQuery.isPending ? (
        <div className={compactMode ? 'space-y-4' : 'space-y-5'} aria-busy="true">
          <p role="status" className="sr-only">
            Loading dashboard…
          </p>

          <div
            className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 ${
              compactMode ? 'gap-2' : 'gap-2.5'
            }`}
          >
            {SUMMARY_METRICS.map((metric) => (
              <div
                key={metric.key}
                className={`rounded-lg border border-slate-200 bg-white motion-safe:animate-pulse ${
                  compactMode ? 'px-2.5 py-2.5' : 'px-3 py-3'
                }`}
              >
                <div className="h-3 w-16 rounded bg-slate-100" />
                <div className="mt-2.5 h-6 w-10 rounded bg-slate-100" />
              </div>
            ))}
          </div>

          <div
            className={`grid grid-cols-1 xl:grid-cols-12 xl:items-stretch ${
              compactMode ? 'gap-4' : 'gap-5'
            }`}
          >
            <div
              className={`flex min-w-0 flex-col xl:col-span-7 ${
                compactMode ? 'gap-4' : 'gap-5'
              }`}
            >
              <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-4 motion-safe:animate-pulse sm:p-5">
                <div className="h-4 w-36 rounded bg-slate-100" />
                <div className="mt-4 space-y-3">
                  <div className="h-10 rounded bg-slate-100" />
                  <div className="h-10 rounded bg-slate-100" />
                </div>
              </div>
              <div className="flex min-h-fit flex-col rounded-lg border border-slate-200 bg-white p-4 motion-safe:animate-pulse sm:p-5 xl:flex-1">
                <div className="h-4 w-36 rounded bg-slate-100" />
                <div className="mt-4 space-y-3">
                  <div className="h-10 rounded bg-slate-100" />
                  <div className="h-10 rounded bg-slate-100" />
                </div>
              </div>
              <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-4 motion-safe:animate-pulse sm:p-5">
                <div className="h-4 w-28 rounded bg-slate-100" />
                <div className="mt-4 space-y-3">
                  <div className="h-10 rounded bg-slate-100" />
                  <div className="h-10 rounded bg-slate-100" />
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4 motion-safe:animate-pulse sm:p-5 xl:col-span-5">
              <div className="h-4 w-32 rounded bg-slate-100" />
              <div className="mt-4 space-y-3">
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
              </div>
            </div>
          </div>
        </div>
      ) : dashboardQuery.isError && !dashboard ? (
        <section
          role="alert"
          className="rounded-lg border border-red-200 bg-white p-5"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-2.5">
              <AlertCircle
                aria-hidden="true"
                strokeWidth={1.75}
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              />
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Could not load dashboard
                </h2>
                <p className="break-words text-sm text-red-700">
                  {apiError(dashboardQuery.error)}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              disabled={dashboardQuery.isFetching}
              onClick={() => void dashboardQuery.refetch()}
            >
              {dashboardQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      ) : dashboard && counts ? (
        <>
          {dashboardQuery.isError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/75 px-4 py-2.5 text-sm text-red-800"
            >
              <span className="flex min-w-0 items-center gap-2 break-words">
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-4 w-4 shrink-0 text-red-600"
                />
                <span>Could not refresh dashboard: {apiError(dashboardQuery.error)}</span>
              </span>
              <button
                type="button"
                className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
                disabled={dashboardQuery.isFetching}
                onClick={() => void dashboardQuery.refetch()}
              >
                {dashboardQuery.isFetching ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}

          <section aria-label="Dashboard summary">
            <dl
              className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 ${
                compactMode ? 'gap-2' : 'gap-2.5'
              }`}
            >
              {SUMMARY_METRICS.map((metric) => {
                const Icon = metric.icon
                const value = counts[metric.key]
                const highlightOverdue = Boolean(metric.highlightWhenPositive && value > 0)

                return (
                  <div
                    key={metric.key}
                    data-count-key={metric.key}
                    className={`min-w-0 rounded-lg border bg-white ${
                      compactMode ? 'px-2.5 py-2.5' : 'px-3 py-3'
                    } ${highlightOverdue ? 'border-red-200' : 'border-slate-200'}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <dt
                        title={metric.label}
                        className={`truncate text-xs font-medium ${
                          highlightOverdue ? 'text-red-700' : 'text-slate-500'
                        }`}
                      >
                        {metric.label}
                      </dt>
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={`h-3.5 w-3.5 shrink-0 ${
                          highlightOverdue ? 'text-red-500' : 'text-slate-400'
                        }`}
                      />
                    </div>
                    <dd
                      className={`tabular-nums font-semibold leading-none tracking-tight ${
                        compactMode ? 'mt-1.5 text-xl' : 'mt-2 text-2xl'
                      } ${highlightOverdue ? 'text-red-700' : 'text-slate-900'}`}
                    >
                      {value}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </section>

          {counts.projects === 0 ? (
            <section
              aria-label="No accessible projects"
              className={`rounded-lg border border-slate-200 bg-white ${
                compactMode ? 'p-4' : 'p-5'
              }`}
            >
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-500"
                  >
                    <Folder className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-[15px] font-semibold text-slate-900">
                      No projects yet
                    </h2>
                    <p className="text-sm text-slate-600">
                      You do not own or belong to any projects yet. Create a project or join one to see your tasks and team activity here.
                    </p>
                  </div>
                </div>
                <Link
                  to="/projects"
                  className="shrink-0 rounded-md bg-teal-800 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  View projects
                </Link>
              </div>
            </section>
          ) : (
            <div
              className={`grid grid-cols-1 xl:grid-cols-12 xl:items-stretch ${
                compactMode ? 'gap-4' : 'gap-5'
              }`}
            >
              <div
                className={`flex min-w-0 flex-col xl:col-span-7 ${
                  compactMode ? 'gap-4' : 'gap-5'
                }`}
              >
                <section
                  aria-label="My assigned tasks"
                  className="min-w-0 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 ${
                      compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                        My assigned tasks
                      </h2>
                      <span className="text-xs font-medium text-slate-500">
                        {counts.assignedToMe > assignedTasks.length
                          ? `Showing ${assignedTasks.length} of ${counts.assignedToMe}`
                          : `${counts.assignedToMe} ${counts.assignedToMe === 1 ? 'task' : 'tasks'}`}
                      </span>
                    </div>
                    <Link
                      to="/tasks"
                      className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-teal-700 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                      <span>View all</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>

                  {assignedTasks.length === 0 ? (
                    <p
                      className={`text-sm text-slate-500 ${
                        compactMode ? 'px-4 py-5' : 'px-4 py-6 sm:px-5'
                      }`}
                    >
                      No tasks are currently assigned to you.
                    </p>
                  ) : (
                    <ul
                      className="divide-y divide-slate-100"
                      data-compact={compactMode}
                    >
                      {assignedTasks.map((task) => {
                        const overdue = isDashboardTaskOverdue(task)

                        return (
                          <li
                            key={task._id}
                            data-task-id={task._id}
                            data-overdue={overdue}
                            className={`border-slate-100 transition-[background-color] ${
                              compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'
                            } ${
                              overdue
                                ? 'bg-red-50/35 hover:bg-red-50/55'
                                : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start sm:gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                  <Link
                                    to={`/tasks/${task._id}`}
                                    className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-slate-900 transition-colors hover:text-teal-700 hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                  >
                                    {task.title}
                                  </Link>
                                  {overdue && (
                                    <span className="shrink-0 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium leading-none text-red-700">
                                      Overdue
                                    </span>
                                  )}
                                </div>

                                <div
                                  className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs ${
                                    compactMode ? 'mt-0.5' : 'mt-1'
                                  }`}
                                >
                                  <Link
                                    to={`/projects/${task.project._id}`}
                                    className="inline-flex min-w-0 max-w-full items-center gap-1 text-slate-500 transition-colors hover:text-slate-700 hover:underline"
                                  >
                                    <Folder
                                      aria-hidden="true"
                                      strokeWidth={1.75}
                                      className="h-3 w-3 shrink-0 text-slate-400"
                                    />
                                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                                      {task.project.name}
                                    </span>
                                  </Link>
                                  <span
                                    className={`inline-flex items-center gap-1 ${
                                      overdue ? 'font-medium text-red-700' : 'text-slate-500'
                                    }`}
                                  >
                                    <Calendar
                                      aria-hidden="true"
                                      strokeWidth={1.75}
                                      className={`h-3 w-3 shrink-0 ${
                                        overdue ? 'text-red-500' : 'text-slate-400'
                                      }`}
                                    />
                                    <span>
                                      {task.dueDate
                                        ? `Due ${formatDashboardDueDate(task.dueDate)}`
                                        : formatDashboardDueDate(null)}
                                    </span>
                                  </span>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:pt-0.5">
                                <span
                                  className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${priorityBadgeClass(task.priority)}`}
                                >
                                  {taskPriorities[task.priority]}
                                </span>
                                <span
                                  className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(task.status)}`}
                                >
                                  {taskStatuses[task.status]}
                                </span>
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>

                <UpcomingDeadlinesCard
                  deadlines={upcomingDeadlines}
                  compactMode={compactMode}
                  className="xl:min-h-fit xl:flex-1 xl:basis-auto xl:shrink-0"
                />

                <section
                  aria-label="My projects"
                  className="min-w-0 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 ${
                      compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                        My projects
                      </h2>
                      <span className="text-xs font-medium text-slate-500">
                        {totalProjects > previewProjects.length && previewProjects.length > 0
                          ? `Showing ${previewProjects.length} of ${totalProjects}`
                          : `${totalProjects} ${totalProjects === 1 ? 'project' : 'projects'}`}
                      </span>
                    </div>
                    <Link
                      to="/projects"
                      className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-teal-700 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>

                  {projectsQuery.isPending ? (
                    <p
                      role="status"
                      className={`text-sm text-slate-500 ${
                        compactMode ? 'px-4 py-4' : 'px-4 py-5 sm:px-5'
                      }`}
                    >
                      Loading projects…
                    </p>
                  ) : projectsQuery.isError ? (
                    <div
                      role="alert"
                      className={`flex flex-wrap items-center justify-between gap-3 text-sm text-red-700 ${
                        compactMode ? 'px-4 py-3' : 'px-4 py-4 sm:px-5'
                      }`}
                    >
                      <span className="min-w-0 break-words">
                        Could not load projects: {apiError(projectsQuery.error)}
                      </span>
                      <button
                        type="button"
                        className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                        disabled={projectsQuery.isFetching}
                        onClick={() => void projectsQuery.refetch()}
                      >
                        {projectsQuery.isFetching ? 'Retrying…' : 'Retry'}
                      </button>
                    </div>
                  ) : previewProjects.length === 0 ? (
                    <p
                      className={`text-sm text-slate-500 ${
                        compactMode ? 'px-4 py-4' : 'px-4 py-5 sm:px-5'
                      }`}
                    >
                      No accessible projects found.
                    </p>
                  ) : (
                    <>
                      {/* Mobile stacked list */}
                      <ul
                        className="divide-y divide-slate-100 sm:hidden"
                        data-compact={compactMode}
                      >
                        {previewProjects.map((project) => {
                          const memberCount = getProjectMemberCount(project)

                          return (
                            <li
                              key={project._id}
                              className={`border-slate-100 ${compactMode ? 'px-4 py-2.5' : 'px-4 py-3'}`}
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  aria-hidden="true"
                                  className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700"
                                >
                                  <FolderClosed className="h-[18px] w-[18px]" strokeWidth={1.75} />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <Link
                                      to={`/projects/${project._id}`}
                                      className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-slate-900 hover:text-teal-700 hover:underline"
                                    >
                                      {project.name}
                                    </Link>
                                    <span
                                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${projectStatusBadgeClass(project.status)}`}
                                    >
                                      {projectStatuses[project.status]}
                                    </span>
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                                    <span className="inline-flex items-center gap-1">
                                      <Users aria-hidden="true" className="h-3 w-3 shrink-0 text-slate-400" strokeWidth={1.75} />
                                      <span>
                                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                                      </span>
                                    </span>
                                    <span>Updated {formatProjectUpdatedAt(project.updatedAt)}</span>
                                  </div>
                                </div>
                              </div>
                            </li>
                          )
                        })}
                      </ul>

                      {/* Tablet & desktop table */}
                      <div className="hidden sm:block">
                        <table className="w-full table-fixed border-collapse text-left">
                          <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                              <th
                                scope="col"
                                className={compactMode ? 'px-4 py-2' : 'px-4 py-2.5 sm:px-5'}
                              >
                                Project
                              </th>
                              <th
                                scope="col"
                                className={`w-[96px] whitespace-nowrap ${
                                  compactMode ? 'px-2.5 py-2' : 'px-3 py-2.5'
                                }`}
                              >
                                Status
                              </th>
                              <th
                                scope="col"
                                className={`w-[108px] whitespace-nowrap ${
                                  compactMode ? 'px-2.5 py-2' : 'px-3 py-2.5'
                                }`}
                              >
                                Members
                              </th>
                              <th
                                scope="col"
                                className={`w-[116px] whitespace-nowrap text-right ${
                                  compactMode ? 'px-4 py-2' : 'px-4 py-2.5 sm:px-5'
                                }`}
                              >
                                Last updated
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {previewProjects.map((project) => {
                              const memberCount = getProjectMemberCount(project)

                              return (
                                <tr
                                  key={project._id}
                                  className="border-slate-100 transition-[background-color] hover:bg-slate-50/80"
                                >
                                  <td
                                    className={`min-w-0 ${
                                      compactMode ? 'px-4 py-2' : 'px-4 py-2.5 sm:px-5'
                                    }`}
                                  >
                                    <div className="flex min-w-0 items-center gap-3">
                                      <span
                                        aria-hidden="true"
                                        className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700"
                                      >
                                        <FolderClosed
                                          className="h-[18px] w-[18px]"
                                          strokeWidth={1.75}
                                        />
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <Link
                                          to={`/projects/${project._id}`}
                                          className="block break-words [overflow-wrap:anywhere] font-medium text-slate-900 transition-colors hover:text-teal-700 hover:underline"
                                        >
                                          {project.name}
                                        </Link>
                                        {!compactMode && project.description && (
                                          <p className="mt-0.5 line-clamp-1 break-words [overflow-wrap:anywhere] text-xs text-slate-500">
                                            {project.description}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  <td
                                    className={`whitespace-nowrap ${
                                      compactMode ? 'px-2.5 py-2' : 'px-3 py-2.5'
                                    }`}
                                  >
                                    <span
                                      className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium ${projectStatusBadgeClass(project.status)}`}
                                    >
                                      {projectStatuses[project.status]}
                                    </span>
                                  </td>
                                  <td
                                    className={`whitespace-nowrap text-xs text-slate-600 ${
                                      compactMode ? 'px-2.5 py-2' : 'px-3 py-2.5'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                                      <Users
                                        aria-hidden="true"
                                        strokeWidth={1.75}
                                        className="h-3.5 w-3.5 text-slate-400"
                                      />
                                      <span>
                                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                                      </span>
                                    </span>
                                  </td>
                                  <td
                                    className={`whitespace-nowrap text-right text-xs tabular-nums text-slate-500 ${
                                      compactMode ? 'px-4 py-2' : 'px-4 py-2.5 sm:px-5'
                                    }`}
                                  >
                                    {formatProjectUpdatedAt(project.updatedAt)}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </section>
              </div>

              <section
                aria-label="Recent activity"
                className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-5 xl:self-start"
              >
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 ${
                      compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'
                    }`}
                  >
                    <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                      Recent activity
                    </h2>
                    {recentActivity.length > 0 && (
                      <span className="text-xs font-medium text-slate-500">
                        Latest {recentActivity.length}{' '}
                        {recentActivity.length === 1 ? 'event' : 'events'}
                      </span>
                    )}
                  </div>

                  {recentActivity.length === 0 ? (
                    <p
                      className={`text-sm text-slate-500 ${
                        compactMode ? 'px-4 py-5' : 'px-4 py-6 sm:px-5'
                      }`}
                    >
                      No recent activity yet.
                    </p>
                  ) : (
                    <ol
                      className="divide-y divide-slate-100"
                      data-compact={compactMode}
                    >
                      {recentActivity.map((event, index) => (
                        <li
                          key={`${event.type}-${event.task._id}-${event.createdAt}-${index}`}
                          data-activity-type={event.type}
                          className={`border-slate-100 ${compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-500"
                            >
                              {event.type === 'comment' ? (
                                <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                              ) : (
                                <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5">
                                <p
                                  className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-slate-600 ${
                                    compactMode ? 'text-xs leading-relaxed' : 'text-[13px] leading-snug'
                                  }`}
                                >
                                  <span className="font-medium text-slate-900">
                                    {event.actor.name}
                                  </span>{' '}
                                  {event.type === 'comment'
                                    ? 'commented on'
                                    : 'changed status on'}{' '}
                                  <Link
                                    to={`/tasks/${event.task._id}`}
                                    className="font-medium text-teal-700 hover:text-teal-800 hover:underline"
                                  >
                                    {event.task.title}
                                  </Link>{' '}
                                  in{' '}
                                  <Link
                                    to={`/projects/${event.project._id}`}
                                    className="font-medium text-slate-700 hover:text-slate-900 hover:underline"
                                  >
                                    {event.project.name}
                                  </Link>
                                </p>
                                <time
                                  dateTime={event.createdAt}
                                  className="shrink-0 text-[11px] tabular-nums text-slate-400"
                                >
                                  {formatCommentTimestamp(event.createdAt)}
                                </time>
                              </div>

                              {event.type === 'comment' ? (
                                <p
                                  title={event.content}
                                  className={`line-clamp-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-md border border-slate-200/75 bg-slate-50/75 text-slate-700 ${
                                    compactMode
                                      ? 'mt-1.5 px-2.5 py-1.5 text-xs leading-relaxed'
                                      : 'mt-2 px-3 py-2 text-[13px] leading-relaxed'
                                  }`}
                                >
                                  {event.content}
                                </p>
                              ) : (
                                <div
                                  className={`flex flex-wrap items-center gap-1.5 ${
                                    compactMode ? 'mt-1.5' : 'mt-2'
                                  }`}
                                >
                                  <span
                                    className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(event.fromStatus)}`}
                                  >
                                    {taskStatuses[event.fromStatus]}
                                  </span>
                                  <ArrowRight
                                    aria-hidden="true"
                                    strokeWidth={1.75}
                                    className="h-3 w-3 shrink-0 text-slate-400"
                                  />
                                  <span className="sr-only">to</span>
                                  <span
                                    className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(event.toStatus)}`}
                                  >
                                    {taskStatuses[event.toStatus]}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
