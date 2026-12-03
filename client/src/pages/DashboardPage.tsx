import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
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
  formatCommentTimestamp,
  priorityBadgeClass,
  statusBadgeClass,
  taskPriorities,
  taskStatuses,
} from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

const MAX_ASSIGNED_PREVIEW = 5
const MAX_RECENT_ACTIVITY = 10

interface SummaryMetric {
  key: keyof DashboardCounts
  label: string
  highlightWhenPositive?: boolean
}

const SUMMARY_METRICS: SummaryMetric[] = [
  { key: 'projects', label: 'Projects' },
  { key: 'tasks', label: 'Total tasks' },
  { key: 'pending', label: 'Pending' },
  { key: 'inProgress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue', highlightWhenPositive: true },
  { key: 'assignedToMe', label: 'Assigned to me' },
]

export function DashboardPage() {
  const user = useAppSelector((state) => state.auth.user)
  const compactMode = useAppSelector((state) => state.ui.compactMode)

  const dashboardQuery = useQuery({
    queryKey: dashboardKey,
    queryFn: ({ signal }) => getDashboard(signal),
    retry: shouldRetryDashboard,
  })

  const dashboard = dashboardQuery.data
  const counts = dashboard?.counts
  const assignedTasks = dashboard?.assignedTasks.slice(0, MAX_ASSIGNED_PREVIEW) ?? []
  const recentActivity = dashboard?.recentActivity.slice(0, MAX_RECENT_ACTIVITY) ?? []

  return (
    <div className={`mx-auto max-w-5xl ${compactMode ? 'space-y-4' : 'space-y-6'}`}>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Welcome back{user ? `, ${user.name}` : ''}
        </h1>
        <p className="text-sm text-slate-600">
          Track your accessible projects, assigned tasks, and recent workspace activity.
        </p>
      </header>

      {dashboardQuery.isPending ? (
        <div className={compactMode ? 'space-y-4' : 'space-y-6'} aria-busy="true">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p role="status" className="text-sm text-slate-600">
              Loading dashboard…
            </p>
          </section>
          <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 ${compactMode ? 'gap-2.5' : 'gap-4'}`}>
            {SUMMARY_METRICS.map((metric) => (
              <div
                key={metric.key}
                className={`animate-pulse rounded-xl border border-slate-200 bg-white shadow-sm ${
                  compactMode ? 'p-3.5' : 'p-5'
                }`}
              >
                <div className="h-3.5 w-20 rounded bg-slate-200" />
                <div className="mt-3 h-7 w-12 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
      ) : dashboardQuery.isError && !dashboard ? (
        <section
          role="alert"
          className="rounded-xl border border-red-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Could not load dashboard
              </h2>
              <p className="break-words text-sm text-red-700">
                {apiError(dashboardQuery.error)}
              </p>
            </div>
            <button
              type="button"
              className="project-button shrink-0"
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
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span className="min-w-0 break-words">
                Could not refresh dashboard: {apiError(dashboardQuery.error)}
              </span>
              <button
                type="button"
                className="project-button shrink-0"
                disabled={dashboardQuery.isFetching}
                onClick={() => void dashboardQuery.refetch()}
              >
                {dashboardQuery.isFetching ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}

          <section aria-label="Dashboard summary">
            <dl
              className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 ${
                compactMode ? 'gap-2.5' : 'gap-4'
              }`}
            >
              {SUMMARY_METRICS.map((metric) => {
                const value = counts[metric.key]
                const highlightOverdue = Boolean(metric.highlightWhenPositive && value > 0)

                return (
                  <div
                    key={metric.key}
                    data-count-key={metric.key}
                    className={`min-w-0 rounded-xl border shadow-sm ${
                      compactMode ? 'p-3.5' : 'p-5'
                    } ${
                      highlightOverdue
                        ? 'border-red-200 bg-red-50/50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <dt
                      className={`text-sm font-medium ${
                        highlightOverdue ? 'text-red-800' : 'text-slate-500'
                      }`}
                    >
                      {metric.label}
                    </dt>
                    <dd
                      className={`tabular-nums font-semibold ${
                        compactMode ? 'mt-1 text-xl' : 'mt-2 text-2xl'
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
              className={`rounded-xl border border-slate-200 bg-white shadow-sm ${
                compactMode ? 'p-4' : 'p-5 sm:p-6'
              }`}
            >
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <h2 className="text-base font-semibold text-slate-900">
                    No projects yet
                  </h2>
                  <p className="text-sm text-slate-600">
                    You do not own or belong to any projects yet. Create a project or join one to see your tasks and team activity here.
                  </p>
                </div>
                <Link to="/projects" className="project-primary shrink-0">
                  View projects
                </Link>
              </div>
            </section>
          ) : (
            <div className={`grid xl:grid-cols-2 ${compactMode ? 'gap-4' : 'gap-6'}`}>
              <section
                aria-label="My assigned tasks"
                className={`min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm ${
                  compactMode ? 'space-y-2.5 p-4' : 'space-y-4 p-5 sm:p-6'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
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
                    className="text-sm font-medium text-teal-800 underline hover:text-teal-700"
                  >
                    View all
                  </Link>
                </div>

                {assignedTasks.length === 0 ? (
                  <p className="text-sm text-slate-600">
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
                          className={`${
                            compactMode ? 'py-2' : 'py-3'
                          } first:pt-0 last:pb-0`}
                        >
                          <div
                            className={`flex flex-col justify-between rounded-lg transition-colors sm:flex-row sm:items-start ${
                              compactMode ? 'gap-1.5 px-2 py-1.5' : 'gap-2.5 px-2.5 py-2'
                            } ${
                              overdue
                                ? 'bg-red-50/60 ring-1 ring-inset ring-red-200/80'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <Link
                                  to={`/tasks/${task._id}`}
                                  className={`min-w-0 break-words [overflow-wrap:anywhere] font-medium text-teal-800 hover:text-teal-700 hover:underline ${
                                    compactMode ? 'text-sm leading-snug' : 'text-sm sm:text-base'
                                  }`}
                                >
                                  {task.title}
                                </Link>
                                {overdue && (
                                  <span className="shrink-0 rounded-full border border-red-200 bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                                    Overdue
                                  </span>
                                )}
                              </div>

                              <div
                                className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-600 ${
                                  compactMode ? 'mt-0.5 text-xs' : 'mt-1 text-sm'
                                }`}
                              >
                                <span className="break-words [overflow-wrap:anywhere]">
                                  Project: {task.project.name}
                                </span>
                                <span
                                  className={overdue ? 'font-medium text-red-700' : 'text-slate-600'}
                                >
                                  {task.dueDate
                                    ? `Due ${formatDashboardDueDate(task.dueDate)}`
                                    : formatDashboardDueDate(null)}
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${priorityBadgeClass(task.priority)}`}
                              >
                                {taskPriorities[task.priority]}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(task.status)}`}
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

              <section
                aria-label="Recent activity"
                className={`min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm ${
                  compactMode ? 'space-y-2.5 p-4' : 'space-y-4 p-5 sm:p-6'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">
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
                  <p className="text-sm text-slate-600">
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
                        className={`${
                          compactMode ? 'py-2' : 'py-3'
                        } first:pt-0 last:pb-0`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <p
                            className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-slate-600 ${
                              compactMode ? 'text-xs leading-relaxed' : 'text-sm'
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
                              className="font-medium text-teal-800 hover:text-teal-700 hover:underline"
                            >
                              {event.task.title}
                            </Link>{' '}
                            in{' '}
                            <span className="font-medium text-slate-700">
                              {event.project.name}
                            </span>
                          </p>
                          <time
                            dateTime={event.createdAt}
                            className="shrink-0 text-xs text-slate-500"
                          >
                            {formatCommentTimestamp(event.createdAt)}
                          </time>
                        </div>

                        {event.type === 'comment' ? (
                          <p
                            className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-md bg-slate-50 text-slate-700 ${
                              compactMode
                                ? 'mt-1.5 px-2.5 py-1.5 text-xs'
                                : 'mt-2 px-3 py-2 text-sm'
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
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(event.fromStatus)}`}
                            >
                              {taskStatuses[event.fromStatus]}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              →
                            </span>
                            <span className="sr-only">to</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(event.toStatus)}`}
                            >
                              {taskStatuses[event.toStatus]}
                            </span>
                          </div>
                        )}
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
