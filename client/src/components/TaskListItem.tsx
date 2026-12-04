import { Link } from 'react-router'
import {
  formatTaskDueDate,
  isTaskOverdue,
  priorityBadgeClass,
  statusBadgeClass,
  taskPriorities,
  taskStatuses,
  type Task,
} from '../lib/tasks'

interface Props {
  task: Task
  compactMode: boolean
  showProject?: boolean
}

export function TaskListItem({ task, compactMode, showProject = true }: Props) {
  const overdue = isTaskOverdue(task)

  return (
    <li>
      <Link
        to={`/tasks/${task._id}`}
        className={`flex flex-col justify-between rounded px-2 transition-colors hover:bg-teal-50 sm:flex-row sm:items-center ${
          compactMode ? 'gap-1.5 py-1.5' : 'gap-3 py-3'
        } ${overdue ? 'bg-red-50/40' : ''}`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`min-w-0 break-words [overflow-wrap:anywhere] font-medium text-teal-800 ${
                compactMode ? 'text-sm leading-tight' : ''
              }`}
            >
              {task.title}
            </span>
            {overdue && (
              <span className="shrink-0 rounded-full border border-red-200 bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                Overdue
              </span>
            )}
          </div>
          <div
            className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-600 ${
              compactMode ? 'text-xs' : 'mt-1 text-sm'
            }`}
          >
            {showProject && task.project && (
              <span className="max-w-full truncate">Project: {task.project.name}</span>
            )}
            <span className="max-w-full truncate">
              Assignee: {task.assignee ? task.assignee.name : 'Unassigned'}
            </span>
            {task.dueDate && (
              <span className={overdue ? 'font-medium text-red-700' : ''}>
                Due {formatTaskDueDate(task.dueDate)}
              </span>
            )}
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
      </Link>
    </li>
  )
}
