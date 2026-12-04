import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Clock,
  Folder,
  ListTodo,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
  type LucideIcon,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { CreateTaskModal } from '../components/CreateTaskModal'
import { DeleteConfirmation } from '../components/DeleteConfirmation'
import { EditProjectModal } from '../components/EditProjectModal'
import { Pagination } from '../components/Pagination'
import { useToast } from '../components/Toast'
import { apiError, shouldRetryApiQuery } from '../lib/api'
import { dashboardKey } from '../lib/dashboard'
import {
  addMember,
  deleteProject,
  detailKey,
  getProject,
  listKey,
  updateProject,
  type ProjectFields,
  type Status,
} from '../lib/projects'
import {
  createTask,
  formatTaskDueDate,
  isTaskOverdue,
  listTasks,
  taskDetailKey,
  taskListKey,
  taskPriorities,
  taskStatuses,
  type CreateTaskPayload,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type TaskStatusFilter,
} from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

const PROJECT_TASKS_LIMIT = 5
const TASK_SKELETON_ROWS = 4
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface ProjectTaskSummary {
  total: number
  pending: number
  inProgress: number
  completed: number
}

const PROJECT_STATUS_META: Record<
  Status,
  { label: string; badgeClass: string; dotClass: string }
> = {
  active: {
    label: 'Active',
    badgeClass: 'border-green-200/80 bg-green-50 text-green-700',
    dotClass: 'bg-green-500',
  },
  'on-hold': {
    label: 'On Hold',
    badgeClass: 'border-amber-200/80 bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'border-purple-200/80 bg-purple-50 text-purple-700',
    dotClass: 'bg-purple-500',
  },
}

const TASK_STATUS_FILTER_OPTIONS: Array<{ value: TaskStatusFilter; label: string }> = [
  { value: '', label: 'All tasks' },
  { value: 'pending', label: taskStatuses.pending },
  { value: 'in-progress', label: taskStatuses['in-progress'] },
  { value: 'completed', label: taskStatuses.completed },
]

const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; dotClass: string; textClass: string }
> = {
  low: {
    label: taskPriorities.low,
    dotClass: 'bg-slate-400',
    textClass: 'text-slate-600',
  },
  medium: {
    label: taskPriorities.medium,
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700',
  },
  high: {
    label: taskPriorities.high,
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-700',
  },
}

const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string; iconClass: string; icon: LucideIcon }
> = {
  pending: {
    label: taskStatuses.pending,
    badgeClass: 'border-slate-200/90 bg-slate-50 text-slate-600',
    iconClass: 'text-slate-400',
    icon: Clock,
  },
  'in-progress': {
    label: taskStatuses['in-progress'],
    badgeClass: 'border-sky-200/80 bg-sky-50/75 text-sky-700',
    iconClass: 'text-sky-600',
    icon: CircleDot,
  },
  completed: {
    label: taskStatuses.completed,
    badgeClass: 'border-emerald-200/80 bg-emerald-50/75 text-emerald-700',
    iconClass: 'text-emerald-600',
    icon: CheckCircle2,
  },
}

const SUMMARY_ITEMS: Array<{
  key: keyof ProjectTaskSummary
  label: string
  accentTeal?: boolean
}> = [
    { key: 'total', label: 'Total tasks' },
    { key: 'pending', label: 'Pending' },
    { key: 'inProgress', label: 'In progress' },
    { key: 'completed', label: 'Completed', accentTeal: true },
  ]

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  const meta = TASK_PRIORITY_META[priority]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium ${meta.textClass}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  )
}

function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const meta = TASK_STATUS_META[status]
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4 ${meta.badgeClass}`}
    >
      <Icon aria-hidden="true" strokeWidth={1.75} className={`h-3.5 w-3.5 shrink-0 ${meta.iconClass}`} />
      <span>{meta.label}</span>
    </span>
  )
}

function AssigneeCell({
  assignee,
  ownerId,
  compactMode,
}: {
  assignee: Task['assignee']
  ownerId: string
  compactMode: boolean
}) {
  if (!assignee) {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={`flex shrink-0 items-center justify-center rounded-full border border-dashed border-slate-200 bg-slate-50 text-slate-400 ${compactMode ? 'h-6 w-6' : 'h-7 w-7'
            }`}
        >
          <User className="h-3.5 w-3.5" strokeWidth={1.75} />
        </span>
        <span className="truncate text-sm text-slate-400">Unassigned</span>
      </div>
    )
  }

  const isProjectOwner = assignee._id === ownerId

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-full border font-medium tracking-tight ${compactMode ? 'h-6 w-6 text-[10px]' : 'h-7 w-7 text-[11px]'
          } ${isProjectOwner
            ? 'border-teal-200/75 bg-teal-50 text-teal-800'
            : 'border-slate-200/80 bg-slate-100 text-slate-600'
          }`}
      >
        {getUserInitials(assignee.name)}
      </span>
      <span title={assignee.name} className="truncate text-sm text-slate-700">
        {assignee.name}
      </span>
    </div>
  )
}

function ProjectTaskRow({
  task,
  ownerId,
  compactMode,
  onOpen,
}: {
  task: Task
  ownerId: string
  compactMode: boolean
  onOpen: (taskId: string) => void
}) {
  const overdue = isTaskOverdue(task)
  const formattedDueDate = formatTaskDueDate(task.dueDate)
  const cellPy = compactMode ? 'py-2.5' : 'py-3.5'

  const handleRowClick = (event: MouseEvent<HTMLTableRowElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('a, button, input, select, textarea')) {
      return
    }
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) {
      return
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    onOpen(task._id)
  }

  return (
    <tr
      data-task-id={task._id}
      data-overdue={overdue}
      onClick={handleRowClick}
      className={`group/row cursor-pointer border-slate-100 transition-[background-color] ${overdue ? 'bg-red-50/25 hover:bg-red-50/45' : 'hover:bg-slate-50/80'
        }`}
    >
      <td className={`min-w-0 pl-5 pr-3 sm:pl-6 ${cellPy}`}>
        <div className="min-w-0">
          <Link
            to={`/tasks/${task._id}`}
            title={task.title}
            className="line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900 transition-colors group-hover/row:text-teal-800 hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {task.title}
          </Link>
          <p
            className={`mt-1 flex min-w-0 items-center gap-1.5 text-xs tabular-nums ${!task.dueDate
                ? 'text-slate-400'
                : overdue
                  ? 'font-medium text-red-700'
                  : 'text-slate-500'
              }`}
          >
            <Calendar
              aria-hidden="true"
              strokeWidth={1.75}
              className={`h-3.5 w-3.5 shrink-0 ${!task.dueDate
                  ? 'text-slate-300'
                  : overdue
                    ? 'text-red-500'
                    : 'text-slate-400'
                }`}
            />
            {task.dueDate ? (
              <span className="truncate">
                <time dateTime={task.dueDate}>Due {formattedDueDate}</time>
                {overdue ? ' · Overdue' : ''}
              </span>
            ) : (
              <span className="truncate">No due date</span>
            )}
          </p>
        </div>
      </td>

      <td className={`px-2 xl:px-3 ${cellPy}`}>
        <AssigneeCell assignee={task.assignee} ownerId={ownerId} compactMode={compactMode} />
      </td>

      <td className={`whitespace-nowrap px-2 xl:px-3 ${cellPy}`}>
        <PriorityIndicator priority={task.priority} />
      </td>

      <td className={`whitespace-nowrap pl-2 pr-4 sm:pr-5 xl:pl-3 xl:pr-6 ${cellPy}`}>
        <TaskStatusBadge status={task.status} />
      </td>
    </tr>
  )
}

function ProjectTaskMobileCard({
  task,
  ownerId,
  compactMode,
}: {
  task: Task
  ownerId: string
  compactMode: boolean
}) {
  const overdue = isTaskOverdue(task)
  const formattedDueDate = formatTaskDueDate(task.dueDate)
  const isProjectOwner = Boolean(task.assignee && task.assignee._id === ownerId)

  return (
    <li data-task-id={task._id} data-overdue={overdue} className="border-slate-100">
      <Link
        to={`/tasks/${task._id}`}
        className={`group block transition-[background-color] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700 ${compactMode ? 'px-4 py-3' : 'px-4 py-3.5 sm:px-5'
          } ${overdue ? 'bg-red-50/25 hover:bg-red-50/45' : 'hover:bg-slate-50/80'}`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <span className="line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900 transition-colors group-hover:text-teal-800">
              {task.title}
            </span>
            <p
              className={`mt-1 flex items-center gap-1.5 text-xs tabular-nums ${!task.dueDate
                  ? 'text-slate-400'
                  : overdue
                    ? 'font-medium text-red-700'
                    : 'text-slate-500'
                }`}
            >
              <Calendar
                aria-hidden="true"
                strokeWidth={1.75}
                className={`h-3.5 w-3.5 shrink-0 ${!task.dueDate
                    ? 'text-slate-300'
                    : overdue
                      ? 'text-red-500'
                      : 'text-slate-400'
                  }`}
              />
              {task.dueDate ? (
                <span>
                  <time dateTime={task.dueDate}>Due {formattedDueDate}</time>
                  {overdue ? ' · Overdue' : ''}
                </span>
              ) : (
                <span>No due date</span>
              )}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700"
          />
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-2 ${compactMode ? 'mt-2.5' : 'mt-3'}`}>
          <div className="flex min-w-0 max-w-full items-center gap-1.5">
            {task.assignee ? (
              <>
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium ${isProjectOwner
                      ? 'border-teal-200/75 bg-teal-50 text-teal-800'
                      : 'border-slate-200/80 bg-slate-100 text-slate-600'
                    }`}
                >
                  {getUserInitials(task.assignee.name)}
                </span>
                <span className="truncate text-xs text-slate-700">{task.assignee.name}</span>
              </>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-200 bg-slate-50 text-slate-400"
                >
                  <User className="h-3 w-3" strokeWidth={1.75} />
                </span>
                <span className="text-xs text-slate-400">Unassigned</span>
              </>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <PriorityIndicator priority={task.priority} />
            <TaskStatusBadge status={task.status} />
          </div>
        </div>
      </Link>
    </li>
  )
}

function ProjectTasksSkeleton({ compactMode }: { compactMode: boolean }) {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading tasks…
      </p>

      <div className="hidden md:block">
        <div
          className={`grid grid-cols-[minmax(0,1fr)_126px_78px_118px] items-center border-y border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-400 xl:grid-cols-[minmax(0,1fr)_172px_108px_142px] ${compactMode ? 'py-2' : 'py-2.5'
            }`}
        >
          <span className="pl-5 pr-3 sm:pl-6">Task name</span>
          <span className="px-2 xl:px-3">Assignee</span>
          <span className="px-2 xl:px-3">Priority</span>
          <span className="pl-2 pr-4 sm:pr-5 xl:pl-3 xl:pr-6">Status</span>
        </div>
        <div className="divide-y divide-slate-100 bg-white">
          {Array.from({ length: TASK_SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className={`grid grid-cols-[minmax(0,1fr)_126px_78px_118px] items-center motion-safe:animate-pulse xl:grid-cols-[minmax(0,1fr)_172px_108px_142px] ${compactMode ? 'py-2.5' : 'py-3.5'
                }`}
            >
              <div className="space-y-1.5 pl-5 pr-3 sm:pl-6">
                <div className="h-4 w-44 max-w-full rounded bg-slate-100" />
                <div className="h-3 w-28 rounded bg-slate-100" />
              </div>
              <div className="flex items-center gap-2 px-2 xl:px-3">
                <div className={`shrink-0 rounded-full bg-slate-100 ${compactMode ? 'h-6 w-6' : 'h-7 w-7'}`} />
                <div className="h-3.5 w-16 rounded bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-3.5 w-14 rounded bg-slate-100" />
              </div>
              <div className="pl-2 pr-4 sm:pr-5 xl:pl-3 xl:pr-6">
                <div className="h-5 w-20 rounded-full bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-100 border-t border-slate-100 bg-white md:hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className={`space-y-2.5 motion-safe:animate-pulse ${compactMode ? 'px-4 py-3' : 'px-4 py-3.5 sm:px-5'
              }`}
          >
            <div className="space-y-1.5">
              <div className="h-4 w-3/4 rounded bg-slate-100" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="h-4 w-24 rounded bg-slate-100" />
              <div className="flex items-center gap-2">
                <div className="h-4 w-14 rounded bg-slate-100" />
                <div className="h-5 w-20 rounded-full bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProjectDetailSkeleton({ compactMode }: { compactMode: boolean }) {
  return (
    <div aria-busy="true" className={compactMode ? 'space-y-4' : 'space-y-5'}>
      <p role="status" className="sr-only">
        Loading project…
      </p>

      <div className="space-y-3 motion-safe:animate-pulse">
        <div className="flex items-center gap-2">
          <div className="h-3.5 w-14 rounded bg-slate-200/80" />
          <div className="h-3.5 w-3 rounded bg-slate-200/60" />
          <div className="h-3.5 w-28 rounded bg-slate-200/80" />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            <div
              className={`shrink-0 rounded-lg bg-slate-200/75 ${compactMode ? 'h-9 w-9' : 'h-10 w-10'
                }`}
            />
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="h-6 w-40 rounded bg-slate-200/80" />
                <div className="h-5 w-16 rounded-full bg-slate-200/70" />
              </div>
              <div className="h-4 w-64 max-w-full rounded bg-slate-200/65" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="h-9 w-28 rounded-lg bg-slate-200/75" />
            <div className="h-9 w-9 rounded-lg bg-slate-200/75" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-2 sm:grid-cols-4">
          {SUMMARY_ITEMS.map((item, index) => (
            <div
              key={item.key}
              className={`motion-safe:animate-pulse ${compactMode ? 'px-4 py-3 sm:px-5' : 'px-4 py-4 sm:px-6 sm:py-5'
                } ${index < 2 ? 'border-b border-slate-100 sm:border-b-0' : ''} ${index % 2 === 0 ? 'border-r border-slate-100 sm:border-r-0' : ''
                } ${index > 0 ? 'sm:border-l sm:border-slate-100' : ''}`}
            >
              <div className="h-3.5 w-20 rounded bg-slate-100" />
              <div className="mt-2.5 h-7 w-10 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 items-start lg:grid-cols-[minmax(0,1fr)_252px] xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] ${compactMode ? 'gap-4' : 'gap-5'
          }`}
      >
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div
            className={`space-y-4 motion-safe:animate-pulse ${compactMode ? 'p-4 sm:px-5' : 'p-5 sm:px-6'
              }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="h-5 w-28 rounded bg-slate-100" />
                <div className="h-3.5 w-56 max-w-full rounded bg-slate-100" />
              </div>
              <div className="h-9 w-28 rounded-lg bg-slate-100" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="h-9 w-36 rounded-lg bg-slate-100" />
              <div className="h-4 w-16 rounded bg-slate-100" />
            </div>
          </div>
          <ProjectTasksSkeleton compactMode={compactMode} />
        </div>

        <div
          className={`rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] motion-safe:animate-pulse ${compactMode ? 'p-4' : 'p-5'
            }`}
        >
          <div className="space-y-1.5">
            <div className="h-5 w-28 rounded bg-slate-100" />
            <div className="h-3.5 w-36 rounded bg-slate-100" />
          </div>
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-slate-100" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-24 rounded bg-slate-100" />
                <div className="h-3 w-36 rounded bg-slate-100" />
              </div>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-slate-100" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-24 rounded bg-slate-100" />
                  <div className="h-3 w-36 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProjectDetailPage() {
  const { id = '' } = useParams()
  return <Detail key={id} id={id} />
}

function Detail({ id }: { id: string }) {
  const user = useAppSelector((state) => state.auth.user)
  const compactMode = useAppSelector((state) => state.ui.compactMode)

  const [editing, setEditing] = useState(false)
  const [creatingTask, setCreatingTask] = useState(false)
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('')
  const [tasksPage, setTasksPage] = useState(1)
  const [confirming, setConfirming] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [memberValidationError, setMemberValidationError] = useState<string | null>(null)

  const memberEmailId = useId()
  const taskStatusFilterId = useId()
  const actionsMenuId = useId()

  const editProjectInFlightRef = useRef(false)
  const createTaskInFlightRef = useRef(false)
  const addMemberInFlightRef = useRef(false)
  const deleteProjectInFlightRef = useRef(false)
  const editProjectButtonRef = useRef<HTMLButtonElement>(null)
  const newTaskButtonRef = useRef<HTMLButtonElement>(null)
  const actionsMenuContainerRef = useRef<HTMLDivElement>(null)
  const actionsButtonRef = useRef<HTMLButtonElement>(null)
  const deleteMenuItemRef = useRef<HTMLButtonElement>(null)

  const toast = useToast()
  const navigate = useNavigate()
  const client = useQueryClient()

  const query = useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => getProject(id, signal),
    enabled: Boolean(id) && !deleted,
    retry: shouldRetryApiQuery,
  })
  const project = query.data

  const tasksQuery = useQuery({
    queryKey: [
      ...taskListKey,
      {
        scope: 'project',
        projectId: id,
        status: statusFilter,
        page: tasksPage,
        limit: PROJECT_TASKS_LIMIT,
      },
    ],
    queryFn: ({ signal }) =>
      listTasks(
        {
          page: tasksPage,
          limit: PROJECT_TASKS_LIMIT,
          projectId: id,
          status: statusFilter || undefined,
        },
        signal,
      ),
    enabled: Boolean(project) && !deleted,
    placeholderData: keepPreviousData,
    retry: shouldRetryApiQuery,
  })
  const tasksList = tasksQuery.data

  const summaryQuery = useQuery<ProjectTaskSummary>({
    queryKey: [...taskListKey, { scope: 'project-summary', projectId: id }],
    queryFn: async ({ signal }) => {
      const [pendingRes, inProgressRes, completedRes] = await Promise.all([
        listTasks({ page: 1, limit: 1, projectId: id, status: 'pending' }, signal),
        listTasks({ page: 1, limit: 1, projectId: id, status: 'in-progress' }, signal),
        listTasks({ page: 1, limit: 1, projectId: id, status: 'completed' }, signal),
      ])
      const pending = pendingRes.total
      const inProgress = inProgressRes.total
      const completed = completedRes.total
      return {
        total: pending + inProgress + completed,
        pending,
        inProgress,
        completed,
      }
    },
    enabled: Boolean(project) && !deleted,
    retry: shouldRetryApiQuery,
  })
  const summary = summaryQuery.data

  useEffect(() => {
    if (tasksList && !tasksQuery.isPlaceholderData) {
      const totalPages = Math.max(1, Math.ceil(tasksList.total / Math.max(1, tasksList.limit)))
      if (tasksPage > totalPages) {
        setTasksPage(totalPages)
      }
    }
  }, [tasksList, tasksPage, tasksQuery.isPlaceholderData])

  useEffect(() => {
    if (!actionsMenuOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && !actionsMenuContainerRef.current?.contains(target)) {
        setActionsMenuOpen(false)
      }
    }

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null
      if (target && !actionsMenuContainerRef.current?.contains(target)) {
        setActionsMenuOpen(false)
      }
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setActionsMenuOpen(false)
        actionsButtonRef.current?.focus()
      } else if (event.key === 'Tab') {
        setActionsMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [actionsMenuOpen])

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: listKey }),
      client.invalidateQueries({ queryKey: detailKey(id) }),
    ])

  const onError = (error: unknown) => toast('error', apiError(error))

  const edit = useMutation({
    mutationFn: (fields: ProjectFields) => updateProject(id, fields),
    onError,
    onSuccess: async () => {
      await refresh()
      void client.invalidateQueries({ queryKey: dashboardKey })
      void client.invalidateQueries({ queryKey: ['tasks'] })
      setEditing(false)
      toast('success', 'Project updated.')
    },
    onSettled: () => {
      editProjectInFlightRef.current = false
    },
  })

  const openEditProjectModal = () => {
    setActionsMenuOpen(false)
    edit.reset()
    setEditing(true)
  }

  const closeEditProjectModal = () => {
    if (edit.isPending || editProjectInFlightRef.current) {
      return
    }
    edit.reset()
    setEditing(false)
  }

  const handleEditProject = (fields: ProjectFields) => {
    if (edit.isPending || editProjectInFlightRef.current) {
      return
    }
    editProjectInFlightRef.current = true
    edit.mutate(fields)
  }

  const add = useMutation({
    mutationFn: (address: string) => addMember(id, address),
    onError,
    onSuccess: async () => {
      await refresh()
      setEmail('')
      setMemberValidationError(null)
      toast('success', 'Member has access.')
    },
    onSettled: () => {
      addMemberInFlightRef.current = false
    },
  })

  const createTaskMutation = useMutation({
    mutationFn: createTask,
    onError,
    onSuccess: (task) => {
      setCreatingTask(false)
      client.setQueryData(taskDetailKey(task._id), task)
      if (!statusFilter || statusFilter === task.status) {
        setTasksPage(1)
      }
      void client.invalidateQueries({ queryKey: taskListKey })
      void client.invalidateQueries({ queryKey: dashboardKey })
      toast('success', 'Task created.')
    },
    onSettled: () => {
      createTaskInFlightRef.current = false
    },
  })

  const openCreateTaskModal = () => {
    createTaskMutation.reset()
    setCreatingTask(true)
  }

  const closeCreateTaskModal = () => {
    if (createTaskMutation.isPending || createTaskInFlightRef.current) {
      return
    }
    createTaskMutation.reset()
    setCreatingTask(false)
  }

  const handleCreateTask = (payload: CreateTaskPayload) => {
    if (createTaskMutation.isPending || createTaskInFlightRef.current) {
      return
    }
    createTaskInFlightRef.current = true
    createTaskMutation.mutate(payload)
  }

  const remove = useMutation({
    mutationFn: () => deleteProject(id),
    onError: (error) => {
      setConfirming(false)
      onError(error)
    },
    onSuccess: async () => {
      setDeleted(true)
      setConfirming(false)
      await Promise.all([
        client.cancelQueries({ queryKey: detailKey(id) }),
        client.cancelQueries({ queryKey: taskListKey }),
      ])
      client.removeQueries({ queryKey: detailKey(id) })
      void client.invalidateQueries({ queryKey: listKey })
      void client.invalidateQueries({ queryKey: ['tasks'] })
      void client.invalidateQueries({ queryKey: dashboardKey })
      toast('success', 'Project deleted.')
      navigate('/projects', { replace: true })
    },
    onSettled: () => {
      deleteProjectInFlightRef.current = false
    },
  })

  const handleConfirmDeleteProject = () => {
    if (remove.isPending || deleteProjectInFlightRef.current) {
      return
    }
    deleteProjectInFlightRef.current = true
    remove.mutate()
  }

  const isOwner = Boolean(project && user?._id === project.owner._id)

  const members = useMemo(() => {
    if (!project) {
      return []
    }
    return project.members.filter((member) => member._id !== project.owner._id)
  }, [project])

  const totalPeople = project ? 1 + members.length : 0

  const memberFormError =
    memberValidationError ?? (add.isError ? apiError(add.error) : null)

  const handleAddMemberSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!project || add.isPending || remove.isPending || addMemberInFlightRef.current) {
      return
    }

    const normalized = email.trim().toLowerCase()
    if (!normalized) {
      setMemberValidationError('Enter a member email address.')
      return
    }
    if (!EMAIL_PATTERN.test(normalized)) {
      setMemberValidationError('Enter a valid email address.')
      return
    }
    if (project.owner.email.toLowerCase() === normalized) {
      setMemberValidationError('The project owner already has access.')
      return
    }
    if (members.some((member) => member.email.toLowerCase() === normalized)) {
      setMemberValidationError('This user is already a member of this project.')
      return
    }

    setMemberValidationError(null)
    add.reset()
    addMemberInFlightRef.current = true
    add.mutate(normalized)
  }

  const handleActionsTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActionsMenuOpen(true)
      window.requestAnimationFrame(() => {
        deleteMenuItemRef.current?.focus()
      })
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (!actionsMenuOpen) {
        event.preventDefault()
        setActionsMenuOpen(true)
        window.requestAnimationFrame(() => {
          deleteMenuItemRef.current?.focus()
        })
      }
    }
  }

  const handleActionsMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault()
      deleteMenuItemRef.current?.focus()
    }
  }

  const handleOpenTask = (taskId: string) => {
    navigate(`/tasks/${taskId}`)
  }

  const handleStatusFilterChange = (nextStatus: TaskStatusFilter) => {
    setStatusFilter(nextStatus)
    setTasksPage(1)
  }

  const activeStatusLabel = statusFilter ? taskStatuses[statusFilter] : ''
  const projectStatusMeta = project ? PROJECT_STATUS_META[project.status] : null

  if (deleted) {
    return null
  }

  return (
    <div
      className={`mx-auto flex w-full max-w-[1280px] flex-1 flex-col ${compactMode ? 'gap-4' : 'gap-5'
        }`}
    >
      {query.isPending ? (
        <ProjectDetailSkeleton compactMode={compactMode} />
      ) : query.isError && !project ? (
        <>
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px]"
          >
            <Link
              to="/projects"
              className="shrink-0 font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Projects
            </Link>
            <ChevronRight
              aria-hidden="true"
              strokeWidth={1.75}
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
            />
            <span aria-current="page" className="font-medium text-slate-800">
              Project unavailable
            </span>
          </nav>

          <section
            role="alert"
            className="rounded-xl border border-red-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
          >
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-start gap-3">
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                />
                <div className="min-w-0 space-y-1">
                  <h1 className="text-base font-semibold text-slate-900">Project unavailable</h1>
                  <p className="break-words text-sm text-red-700">{apiError(query.error)}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  to="/projects"
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Back to projects
                </Link>
                <button
                  type="button"
                  disabled={query.isFetching}
                  onClick={() => void query.refetch()}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-800 px-3.5 text-sm font-medium text-white transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50"
                >
                  {query.isFetching ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            </div>
          </section>
        </>
      ) : project && projectStatusMeta ? (
        <>
          {query.isError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/75 px-4 py-2.5 text-sm text-red-800"
            >
              <span className="flex min-w-0 items-center gap-2 break-words">
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-4 w-4 shrink-0 text-red-600"
                />
                <span>Could not refresh project: {apiError(query.error)}</span>
              </span>
              <button
                type="button"
                disabled={query.isFetching}
                onClick={() => void query.refetch()}
                className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                {query.isFetching ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}

          {/* Unenclosed Project Header */}
          <header className={`shrink-0 ${compactMode ? 'space-y-2.5' : 'space-y-3'}`}>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <Link
                to="/projects"
                className="shrink-0 font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Projects
              </Link>
              <ChevronRight
                aria-hidden="true"
                strokeWidth={1.75}
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
              />
              <span
                aria-current="page"
                title={project.name}
                className="min-w-0 truncate font-medium text-slate-800"
              >
                {project.name}
              </span>
            </nav>

            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700 ${compactMode ? 'h-9 w-9' : 'h-10 w-10'
                    }`}
                >
                  <Folder className={compactMode ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.75} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="min-w-0 break-words [overflow-wrap:anywhere] text-xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[22px]">
                      {project.name}
                    </h1>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4 ${projectStatusMeta.badgeClass}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${projectStatusMeta.dotClass}`}
                      />
                      {projectStatusMeta.label}
                    </span>
                  </div>

                  {project.description ? (
                    <p
                      className={`mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-slate-500 ${compactMode ? 'text-[13px] leading-snug' : 'text-sm leading-relaxed'
                        }`}
                    >
                      {project.description}
                    </p>
                  ) : (
                    <p
                      className={`mt-1 text-slate-400 ${compactMode ? 'text-[13px] leading-snug' : 'text-sm leading-relaxed'
                        }`}
                    >
                      No description provided.
                    </p>
                  )}
                </div>
              </div>

              {isOwner && (
                <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto sm:pt-0.5">
                  <button
                    ref={editProjectButtonRef}
                    type="button"
                    disabled={remove.isPending}
                    onClick={openEditProjectModal}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
                  >
                    <Pencil
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className="h-3.5 w-3.5 shrink-0 text-slate-500"
                    />
                    <span>Edit project</span>
                  </button>

                  <div ref={actionsMenuContainerRef} className="relative shrink-0">
                    <button
                      ref={actionsButtonRef}
                      type="button"
                      aria-label="Project actions"
                      aria-haspopup="menu"
                      aria-expanded={actionsMenuOpen}
                      aria-controls={actionsMenuOpen ? actionsMenuId : undefined}
                      disabled={remove.isPending}
                      onClick={() => setActionsMenuOpen((open) => !open)}
                      onKeyDown={handleActionsTriggerKeyDown}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 ${actionsMenuOpen
                          ? 'border-slate-300 bg-slate-50 text-slate-800'
                          : 'border-slate-200/90 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700'
                        }`}
                    >
                      <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>

                    {actionsMenuOpen && (
                      <div
                        id={actionsMenuId}
                        role="menu"
                        aria-label="Project actions"
                        onKeyDown={handleActionsMenuKeyDown}
                        className="absolute right-0 top-full z-20 mt-1.5 min-w-[172px] max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
                      >
                        <button
                          ref={deleteMenuItemRef}
                          type="button"
                          role="menuitem"
                          disabled={edit.isPending || add.isPending || remove.isPending}
                          onClick={() => {
                            setActionsMenuOpen(false)
                            setConfirming(true)
                          }}
                          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus:bg-red-50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className="h-4 w-4 shrink-0 text-red-600"
                          />
                          <span>Delete project</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </header>

          {/* Task Summary Strip */}
          <section
            aria-label="Task summary"
            className="shrink-0 rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            {summaryQuery.isPending && (
              <p role="status" className="sr-only">
                Loading task summary…
              </p>
            )}

            <dl className="grid grid-cols-2 sm:grid-cols-4">
              {SUMMARY_ITEMS.map((item, index) => {
                const value = summary?.[item.key]
                const mobileBorders = [
                  index < 2 ? 'border-b border-slate-100 sm:border-b-0' : '',
                  index % 2 === 0 ? 'border-r border-slate-100 sm:border-r-0' : '',
                ].join(' ')
                const desktopDivider =
                  index > 0
                    ? compactMode
                      ? "relative sm:before:absolute sm:before:inset-y-3 sm:before:left-0 sm:before:w-px sm:before:bg-slate-200/75 sm:before:content-['']"
                      : "relative sm:before:absolute sm:before:inset-y-4 sm:before:left-0 sm:before:w-px sm:before:bg-slate-200/75 sm:before:content-['']"
                    : ''

                return (
                  <div
                    key={item.key}
                    data-count-key={item.key}
                    className={`min-w-0 ${compactMode ? 'px-4 py-3 sm:px-5' : 'px-4 py-4 sm:px-6 sm:py-5'
                      } ${mobileBorders} ${desktopDivider}`}
                  >
                    <dt className="truncate text-xs font-medium text-slate-500 sm:text-[13px]">
                      {item.label}
                    </dt>
                    <dd
                      className={`font-medium tabular-nums leading-none tracking-tight ${compactMode ? 'mt-1.5 text-xl sm:text-2xl' : 'mt-2 text-2xl sm:text-[26px]'
                        } ${item.accentTeal && typeof value === 'number' && value > 0
                          ? 'text-teal-700'
                          : 'text-slate-900'
                        }`}
                    >
                      {summaryQuery.isPending ? (
                        <span
                          aria-hidden="true"
                          className="inline-block h-6 w-9 rounded bg-slate-100 motion-safe:animate-pulse"
                        />
                      ) : value !== undefined ? (
                        value
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>

            {summaryQuery.isError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 text-xs text-red-700 sm:px-6"
              >
                <span className="flex min-w-0 items-center gap-1.5 break-words">
                  <AlertCircle
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0 text-red-600"
                  />
                  <span>
                    Could not {summary ? 'refresh' : 'load'} task counts: {apiError(summaryQuery.error)}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={summaryQuery.isFetching}
                  onClick={() => void summaryQuery.refetch()}
                  className="shrink-0 font-medium underline hover:text-red-900 disabled:opacity-50"
                >
                  {summaryQuery.isFetching ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            )}
          </section>

          {/* Main Two-Column Content */}
          <div
            className={`grid grid-cols-1 items-start lg:flex-1 lg:grid-cols-[minmax(0,1fr)_252px] lg:items-stretch xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] ${compactMode ? 'gap-4' : 'gap-5'
              }`}
          >
            {/* Left (~70%): Project Tasks */}
            <section
              aria-label="Project tasks"
              className="flex min-w-0 flex-col rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div
                className={`shrink-0 ${compactMode ? 'space-y-3 p-4 sm:px-5' : 'space-y-4 p-5 sm:px-6'
                  }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-base font-semibold tracking-tight text-slate-900">
                      Project tasks
                    </h2>
                    <p className="text-sm text-slate-500">
                      Manage and track tasks in this project.
                    </p>
                  </div>

                  <button
                    ref={newTaskButtonRef}
                    type="button"
                    onClick={openCreateTaskModal}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg bg-teal-800 px-3.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:self-auto"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>New task</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-[148px] flex-1 sm:w-44 sm:flex-initial">
                    <label htmlFor={taskStatusFilterId} className="sr-only">
                      Filter project tasks by status
                    </label>
                    <select
                      id={taskStatusFilterId}
                      value={statusFilter}
                      onChange={(event) =>
                        handleStatusFilterChange(event.target.value as TaskStatusFilter)
                      }
                      className="block h-9 w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-10 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                    >
                      {TASK_STATUS_FILTER_OPTIONS.map((option) => (
                        <option key={option.value || 'all'} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    />
                  </div>

                  <Link
                    to={`/tasks?projectId=${project._id}`}
                    className="group/link inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium text-teal-700 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    <span>View all</span>
                    <ArrowRight
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover/link:translate-x-0.5"
                    />
                  </Link>
                </div>
              </div>

              {tasksQuery.isPending ? (
                <ProjectTasksSkeleton compactMode={compactMode} />
              ) : tasksQuery.isError && !tasksList ? (
                <div className={compactMode ? 'px-4 pb-4 sm:px-5' : 'px-5 pb-5 sm:px-6'}>
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50/40 p-4"
                  >
                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <AlertCircle
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <h3 className="text-sm font-semibold text-slate-900">
                            Could not load tasks
                          </h3>
                          <p className="break-words text-sm text-red-700">
                            {apiError(tasksQuery.error)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={tasksQuery.isFetching}
                        onClick={() => void tasksQuery.refetch()}
                        className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50"
                      >
                        {tasksQuery.isFetching ? 'Retrying…' : 'Retry'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : tasksList ? (
                <>
                  {tasksQuery.isError && (
                    <div className={compactMode ? 'px-4 pb-3 sm:px-5' : 'px-5 pb-4 sm:px-6'}>
                      <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/75 px-3.5 py-2 text-sm text-red-800"
                      >
                        <span className="flex min-w-0 items-center gap-2 break-words">
                          <AlertCircle
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className="h-4 w-4 shrink-0 text-red-600"
                          />
                          <span>Could not refresh tasks: {apiError(tasksQuery.error)}</span>
                        </span>
                        <button
                          type="button"
                          disabled={tasksQuery.isFetching}
                          onClick={() => void tasksQuery.refetch()}
                          className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
                        >
                          {tasksQuery.isFetching ? 'Retrying…' : 'Retry'}
                        </button>
                      </div>
                    </div>
                  )}

                  {tasksList.total === 0 ? (
                    <div
                      className={`border-t border-slate-100 text-center ${compactMode ? 'px-4 py-8 sm:px-5' : 'px-5 py-10 sm:px-6'
                        }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl ${statusFilter
                            ? 'bg-slate-100 text-slate-500'
                            : 'border border-teal-100 bg-teal-50 text-teal-700'
                          }`}
                      >
                        {statusFilter ? (
                          <Search className="h-5 w-5" strokeWidth={1.75} />
                        ) : (
                          <ListTodo className="h-5 w-5" strokeWidth={1.75} />
                        )}
                      </span>
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">
                        {statusFilter
                          ? `No ${activeStatusLabel.toLowerCase()} tasks`
                          : 'No tasks yet'}
                      </h3>
                      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                        {statusFilter
                          ? `There are no ${activeStatusLabel.toLowerCase()} tasks in this project.`
                          : 'Create your first task to start organizing work in this project.'}
                      </p>
                      <div className="mt-4 flex justify-center">
                        {statusFilter ? (
                          <button
                            type="button"
                            onClick={() => handleStatusFilterChange('')}
                            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                          >
                            Show all tasks
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={openCreateTaskModal}
                            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-teal-800 px-3.5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                          >
                            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                            <span>New task</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : !tasksList.tasks.length ? (
                    <ProjectTasksSkeleton compactMode={compactMode} />
                  ) : (
                    <>
                      <div
                        className={`flex-1 transition-opacity duration-150 ${tasksQuery.isPlaceholderData ? 'opacity-60' : ''
                          }`}
                      >
                        {/* Desktop & Tablet Table */}
                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full table-fixed border-collapse text-left">
                            <thead>
                              <tr className="border-y border-slate-200/80 bg-slate-50/75 text-xs font-medium text-slate-500">
                                <th
                                  scope="col"
                                  className={`pl-5 pr-3 font-medium sm:pl-6 ${compactMode ? 'py-2' : 'py-2.5'
                                    }`}
                                >
                                  Task name
                                </th>
                                <th
                                  scope="col"
                                  className={`w-[126px] px-2 font-medium xl:w-[172px] xl:px-3 ${compactMode ? 'py-2' : 'py-2.5'
                                    }`}
                                >
                                  Assignee
                                </th>
                                <th
                                  scope="col"
                                  className={`w-[78px] px-2 font-medium xl:w-[108px] xl:px-3 ${compactMode ? 'py-2' : 'py-2.5'
                                    }`}
                                >
                                  Priority
                                </th>
                                <th
                                  scope="col"
                                  className={`w-[118px] pl-2 pr-4 font-medium sm:pr-5 xl:w-[142px] xl:pl-3 xl:pr-6 ${compactMode ? 'py-2' : 'py-2.5'
                                    }`}
                                >
                                  Status
                                </th>
                              </tr>
                            </thead>
                            <tbody
                              data-compact={compactMode}
                              className="divide-y divide-slate-100 bg-white"
                            >
                              {tasksList.tasks.map((task) => (
                                <ProjectTaskRow
                                  key={task._id}
                                  task={task}
                                  ownerId={project.owner._id}
                                  compactMode={compactMode}
                                  onOpen={handleOpenTask}
                                />
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Mobile Task List */}
                        <ul
                          data-compact={compactMode}
                          className="divide-y divide-slate-100 border-t border-slate-100 bg-white md:hidden"
                        >
                          {tasksList.tasks.map((task) => (
                            <ProjectTaskMobileCard
                              key={task._id}
                              task={task}
                              ownerId={project.owner._id}
                              compactMode={compactMode}
                            />
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`mt-auto border-t border-slate-100 ${compactMode ? 'px-4 py-3 sm:px-5' : 'px-5 py-3.5 sm:px-6'
                          }`}
                      >
                        <Pagination
                          page={tasksPage}
                          limit={tasksList.limit}
                          total={tasksList.total}
                          itemLabel="task"
                          bordered={false}
                          onChange={setTasksPage}
                        />
                      </div>
                    </>
                  )}
                </>
              ) : null}
            </section>

            {/* Right (~30%): Project Team */}
            <aside
              aria-label="Project team"
              className={`min-w-0 rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:self-start ${compactMode ? 'p-4' : 'p-5'
                }`}
            >
              <div className="space-y-0.5">
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Project team
                </h2>
                <p className="text-sm tabular-nums text-slate-500">
                  {totalPeople} {totalPeople === 1 ? 'person' : 'people'} in this project
                </p>
              </div>

              {/* Owner */}
              <div className={compactMode ? 'mt-3.5' : 'mt-4'}>
                <h3 className="text-xs font-medium text-slate-500">Owner</h3>
                <div className={`flex items-center gap-3 ${compactMode ? 'mt-2' : 'mt-2.5'}`}>
                  <span
                    aria-hidden="true"
                    className={`flex shrink-0 items-center justify-center rounded-full border border-teal-200/75 bg-teal-50 font-medium tracking-tight text-teal-800 ${compactMode ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-xs'
                      }`}
                  >
                    {getUserInitials(project.owner.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      title={project.owner.name}
                      className="break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900"
                    >
                      {project.owner.name}
                    </p>
                    <p
                      title={project.owner.email}
                      className="break-words [overflow-wrap:anywhere] text-xs leading-snug text-slate-500"
                    >
                      {project.owner.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Members */}
              <div
                className={`border-t border-slate-100 ${compactMode ? 'mt-3.5 pt-3.5' : 'mt-4 pt-4'
                  }`}
              >
                <h3 className="text-xs font-medium tabular-nums text-slate-500">
                  Members ({members.length})
                </h3>
                {members.length > 0 ? (
                  <ul className={compactMode ? 'mt-2.5 space-y-2.5' : 'mt-3 space-y-3'}>
                    {members.map((member) => (
                      <li key={member._id} className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={`flex shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-slate-100 font-medium tracking-tight text-slate-600 ${compactMode ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-xs'
                            }`}
                        >
                          {getUserInitials(member.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            title={member.name}
                            className="break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900"
                          >
                            {member.name}
                          </p>
                          <p
                            title={member.email}
                            className="break-words [overflow-wrap:anywhere] text-xs leading-snug text-slate-500"
                          >
                            {member.email}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-slate-400">No members yet.</p>
                )}
              </div>

              {/* Add Member (Owner Only) */}
              {isOwner && (
                <div
                  className={`border-t border-slate-100 ${compactMode ? 'mt-3.5 pt-3.5' : 'mt-4 pt-4'
                    }`}
                >
                  <form
                    noValidate
                    onSubmit={handleAddMemberSubmit}
                    className={compactMode ? 'space-y-2.5' : 'space-y-3'}
                  >
                    <div>
                      <label
                        htmlFor={memberEmailId}
                        className="mb-1.5 block text-[13px] font-medium text-slate-700"
                      >
                        Add a member
                      </label>
                      <div className="relative">
                        <Mail
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id={memberEmailId}
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="Enter member email"
                          disabled={add.isPending || remove.isPending}
                          value={email}
                          aria-invalid={Boolean(memberFormError)}
                          aria-describedby={memberFormError ? `${memberEmailId}-error` : undefined}
                          onChange={(event) => {
                            setEmail(event.target.value)
                            if (memberValidationError) {
                              setMemberValidationError(null)
                            }
                            if (add.isError) {
                              add.reset()
                            }
                          }}
                          className={`block w-full rounded-lg border bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${compactMode ? 'h-9' : 'h-10'
                            } ${memberFormError
                              ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                              : 'border-slate-200 hover:border-slate-300 focus:border-teal-700 focus:ring-teal-700/15'
                            }`}
                        />
                      </div>

                      {memberFormError && (
                        <p
                          id={`${memberEmailId}-error`}
                          role="alert"
                          className="mt-1.5 break-words text-xs text-red-600"
                        >
                          {memberFormError}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={add.isPending || remove.isPending}
                      aria-busy={add.isPending}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-200/80 bg-teal-50/90 px-3.5 text-sm font-medium text-teal-800 transition-colors hover:border-teal-300/80 hover:bg-teal-100/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-55 ${compactMode ? 'h-9' : 'h-10'
                        }`}
                    >
                      <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{add.isPending ? 'Adding…' : 'Add member'}</span>
                    </button>
                  </form>
                </div>
              )}
            </aside>
          </div>

          {isOwner && editing && (
            <EditProjectModal
              project={project}
              pending={edit.isPending}
              serverError={edit.error}
              fallbackFocusRef={editProjectButtonRef}
              onSubmit={handleEditProject}
              onClose={closeEditProjectModal}
            />
          )}

          {creatingTask && (
            <CreateTaskModal
              lockedProject={project}
              pending={createTaskMutation.isPending}
              serverError={createTaskMutation.error}
              fallbackFocusRef={newTaskButtonRef}
              onSubmit={handleCreateTask}
              onClose={closeCreateTaskModal}
            />
          )}

          {isOwner && confirming && (
            <DeleteConfirmation
              name={project.name}
              title="Delete project?"
              confirmLabel="Delete project"
              pending={remove.isPending}
              onCancel={() => {
                setConfirming(false)
                window.requestAnimationFrame(() => {
                  actionsButtonRef.current?.focus()
                })
              }}
              onConfirm={handleConfirmDeleteProject}
            />
          )}
        </>
      ) : null}
    </div>
  )
}
