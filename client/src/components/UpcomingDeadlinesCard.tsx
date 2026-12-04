import { Calendar, CalendarCheck, Folder } from 'lucide-react'
import { Link } from 'react-router'
import {
  formatUpcomingDeadline,
  type DashboardUpcomingDeadline,
} from '../lib/dashboard'
import { priorityBadgeClass, taskPriorities } from '../lib/tasks'

interface UpcomingDeadlinesCardProps {
  deadlines: DashboardUpcomingDeadline[]
  compactMode: boolean
  className?: string
}

export function UpcomingDeadlinesCard({
  deadlines,
  compactMode,
  className = '',
}: UpcomingDeadlinesCardProps) {
  return (
    <section
      aria-label="Upcoming deadlines"
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white ${className}`}
    >
      <div
        className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-100 ${
          compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'
        }`}
      >
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
          Upcoming deadlines
        </h2>
        <span className="text-xs font-medium text-slate-500">Next 7 days</span>
      </div>

      {deadlines.length === 0 ? (
        <div
          data-empty-state="upcoming-deadlines"
          className={`flex flex-1 flex-col items-center justify-center text-center ${
            compactMode ? 'px-4 py-6' : 'px-4 py-8 sm:px-5'
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-full border border-teal-100 bg-teal-50 text-teal-700 ${
              compactMode ? 'h-9 w-9' : 'h-10 w-10'
            }`}
          >
            <CalendarCheck
              className={compactMode ? 'h-[18px] w-[18px]' : 'h-5 w-5'}
              strokeWidth={1.75}
            />
          </span>
          <p className={`font-medium text-slate-900 ${compactMode ? 'mt-2.5 text-sm' : 'mt-3 text-sm'}`}>
            You&apos;re all caught up
          </p>
          <p className={`text-slate-500 ${compactMode ? 'mt-0.5 text-xs' : 'mt-1 text-xs'}`}>
            No upcoming task deadlines.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100" data-compact={compactMode}>
          {deadlines.map((task) => {
            const deadline = formatUpcomingDeadline(task.dueDate)

            return (
              <li
                key={task._id}
                data-deadline-task-id={task._id}
                className="border-slate-100"
              >
                <Link
                  to={`/tasks/${task._id}`}
                  className={`group block transition-[background-color] hover:bg-slate-50/80 focus-visible:bg-slate-50/80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 ${
                    compactMode ? 'px-4 py-2.5' : 'px-4 py-3 sm:px-5'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-slate-900 transition-colors group-hover:text-teal-700">
                        {task.title}
                      </p>

                      <div
                        className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 ${
                          compactMode ? 'mt-0.5' : 'mt-1'
                        }`}
                      >
                        <span className="inline-flex min-w-0 max-w-full items-center gap-1">
                          <Folder
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className="h-3 w-3 shrink-0 text-slate-400"
                          />
                          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                            {task.project.name}
                          </span>
                        </span>

                        <span
                          title={deadline.fullDate}
                          className={`inline-flex items-center gap-1 ${
                            deadline.isToday ? 'font-medium text-teal-700' : 'text-slate-600'
                          }`}
                        >
                          <Calendar
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className={`h-3 w-3 shrink-0 ${
                              deadline.isToday ? 'text-teal-600' : 'text-slate-400'
                            }`}
                          />
                          <span>{deadline.relativeLabel}</span>
                          {deadline.shortDate && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span className="font-normal tabular-nums text-slate-500">
                                {deadline.shortDate}
                              </span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                      <span
                        className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${priorityBadgeClass(task.priority)}`}
                      >
                        {taskPriorities[task.priority]}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
