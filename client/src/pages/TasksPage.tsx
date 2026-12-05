import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Clock,
  Flag,
  Folder,
  ListChecks,
  ListTodo,
  User,
  type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { CreateTaskModal } from '../components/CreateTaskModal'
import {
  ListingCountBadge,
  ListingEmptyState,
  ListingLoadError,
  ListingPageHeader,
  ListingRefreshError,
  ListingSearchInput,
  ListingStatusTabs,
  ListingSurface,
  type StatusTabOption,
} from '../components/ListingShell'
import { Pagination } from '../components/Pagination'
import { apiError, shouldRetryApiQuery } from '../lib/api'
import { dashboardKey } from '../lib/dashboard'
import { allProjectsKey, listAllProjects } from '../lib/projects'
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
  type TaskPriorityFilter,
  type TaskStatus,
  type TaskStatusFilter,
} from '../lib/tasks'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import { useAppSelector } from '../store/hooks'

const TASKS_PAGE_LIMIT = 10
const SKELETON_ROWS = 5

const STATUS_TABS: ReadonlyArray<StatusTabOption<TaskStatusFilter>> = [
  { value: '', label: 'All tasks' },
  { value: 'pending', label: taskStatuses.pending },
  { value: 'in-progress', label: taskStatuses['in-progress'] },
  { value: 'completed', label: taskStatuses.completed },
]

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string; iconClass: string }
> = {
  low: {
    label: taskPriorities.low,
    badgeClass: 'border-slate-200/80 bg-slate-50 text-slate-600',
    iconClass: 'text-slate-400',
  },
  medium: {
    label: taskPriorities.medium,
    badgeClass: 'border-amber-200/80 bg-amber-50/75 text-amber-700',
    iconClass: 'text-amber-500',
  },
  high: {
    label: taskPriorities.high,
    badgeClass: 'border-rose-200/80 bg-rose-50/75 text-rose-700',
    iconClass: 'text-rose-500',
  },
}

const STATUS_META: Record<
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

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const shortUtcDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

function formatShortFilterDate(ymd: string): string {
  const parts = ymd.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return ymd
  }
  const [year, month, day] = parts
  const date = new Date(Date.UTC(year, month - 1, day))
  if (Number.isNaN(date.getTime())) {
    return ymd
  }
  return shortUtcDateFormatter.format(date)
}

function formatDueDateRangeLabel(dueFrom: string, dueTo: string): string {
  if (dueFrom && dueTo) {
    if (dueFrom === dueTo) {
      return formatShortFilterDate(dueFrom)
    }
    return `${formatShortFilterDate(dueFrom)} – ${formatShortFilterDate(dueTo)}`
  }
  if (dueFrom) {
    return `From ${formatShortFilterDate(dueFrom)}`
  }
  if (dueTo) {
    return `Until ${formatShortFilterDate(dueTo)}`
  }
  return 'Due date'
}

function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const meta = PRIORITY_META[priority]
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4 ${meta.badgeClass}`}
    >
      <Flag aria-hidden="true" strokeWidth={1.75} className={`h-3 w-3 shrink-0 ${meta.iconClass}`} />
      <span>{meta.label}</span>
    </span>
  )
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const meta = STATUS_META[status]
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

function AssigneeCell({ assignee }: { assignee: Task['assignee'] }) {
  if (!assignee) {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50 text-slate-400"
        >
          <User className="h-3.5 w-3.5" strokeWidth={1.75} />
        </span>
        <span className="truncate text-sm text-slate-400">Unassigned</span>
      </div>
    )
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-teal-200/75 bg-teal-50 text-[11px] font-medium tracking-tight text-teal-800"
      >
        {getUserInitials(assignee.name)}
      </span>
      <span title={assignee.name} className="truncate text-sm text-slate-700">
        {assignee.name}
      </span>
    </div>
  )
}

function TaskTableRow({
  task,
  onOpen,
}: {
  task: Task
  onOpen: (taskId: string) => void
}) {
  const overdue = isTaskOverdue(task)
  const formattedDueDate = formatTaskDueDate(task.dueDate)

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
      <td className="min-w-0 py-3.5 pl-4 pr-3 sm:pl-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md border border-teal-200/75 bg-teal-50 text-teal-700 lg:flex"
          >
            <ListChecks className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <Link
              to={`/tasks/${task._id}`}
              title={task.title}
              className="line-clamp-2 cursor-pointer break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900 transition-colors group-hover/row:text-teal-800 hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {task.title}
            </Link>
            {task.project && (
              <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                <Folder
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                />
                <span title={task.project.name} className="truncate">
                  {task.project.name}
                </span>
              </p>
            )}
          </div>
        </div>
      </td>

      <td className="px-2 py-3.5 xl:px-3">
        <AssigneeCell assignee={task.assignee} />
      </td>

      <td className="whitespace-nowrap px-2 py-3.5 xl:px-3">
        <PriorityBadge priority={task.priority} />
      </td>

      <td className="whitespace-nowrap px-2 py-3.5 xl:px-3">
        <StatusBadge status={task.status} />
      </td>

      <td className="whitespace-nowrap px-2 py-3.5 xl:px-3">
        <div className="flex flex-col">
          <span
            className={`inline-flex items-center gap-1.5 text-[13px] tabular-nums ${!task.dueDate
              ? 'text-slate-400'
              : overdue
                ? 'font-medium text-red-700'
                : 'text-slate-600'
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
              <time dateTime={task.dueDate}>{formattedDueDate}</time>
            ) : (
              <span>{formattedDueDate}</span>
            )}
          </span>
          {overdue && (
            <span className="mt-0.5 pl-5 text-[11px] font-medium leading-none text-red-600">
              Overdue
            </span>
          )}
        </div>
      </td>

      <td className="py-3.5 pl-1 pr-3 text-right xl:pr-5">
        <ChevronRight
          aria-hidden="true"
          strokeWidth={1.75}
          className="ml-auto h-4 w-4 text-slate-400 transition-transform duration-150 group-hover/row:translate-x-0.5 group-hover/row:text-teal-700"
        />
      </td>
    </tr>
  )
}

function TaskMobileCard({ task }: { task: Task }) {
  const overdue = isTaskOverdue(task)
  const formattedDueDate = formatTaskDueDate(task.dueDate)

  return (
    <li data-task-id={task._id} data-overdue={overdue} className="border-slate-100">
      <Link
        to={`/tasks/${task._id}`}
        className={`group block p-3.5 transition-[background-color] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700 ${
          overdue ? 'bg-red-50/25 hover:bg-red-50/45' : 'hover:bg-slate-50/80'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-teal-200/75 bg-teal-50 text-teal-700"
            >
              <ListChecks className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <span className="line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900 transition-colors group-hover:text-teal-800">
                {task.title}
              </span>
              {task.project && (
                <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                  <Folder
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  />
                  <span className="truncate">{task.project.name}</span>
                </p>
              )}
            </div>
          </div>
          <ChevronRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700"
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
          {overdue && (
            <span className="inline-flex items-center rounded-md border border-red-200/80 bg-red-50 px-2 py-0.5 text-[11px] font-medium leading-4 text-red-700">
              Overdue
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <div className="flex min-w-0 max-w-full items-center gap-1.5">
            {task.assignee ? (
              <>
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-teal-200/75 bg-teal-50 text-[10px] font-medium text-teal-800"
                >
                  {getUserInitials(task.assignee.name)}
                </span>
                <span className="truncate text-slate-700">{task.assignee.name}</span>
              </>
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-dashed border-slate-200 bg-slate-50 text-slate-400"
                >
                  <User className="h-3 w-3" strokeWidth={1.75} />
                </span>
                <span className="text-slate-400">Unassigned</span>
              </>
            )}
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 tabular-nums ${!task.dueDate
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
              <time dateTime={task.dueDate}>{formattedDueDate}</time>
            ) : (
              <span>{formattedDueDate}</span>
            )}
          </span>
        </div>
      </Link>
    </li>
  )
}

function TasksListSkeleton() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading tasks…
      </p>

      {/* Desktop & tablet table skeleton */}
      <div className="hidden overflow-hidden rounded-lg border border-slate-200/80 md:block">
        <div className="grid grid-cols-[minmax(0,1fr)_128px_94px_120px_122px_32px] items-center border-b border-slate-200/80 bg-slate-50/70 py-2.5 text-xs font-medium text-slate-400 xl:grid-cols-[minmax(0,1fr)_180px_120px_144px_154px_44px]">
          <span className="pl-4 pr-3 sm:pl-5">Task name</span>
          <span className="px-2 xl:px-3">Assignee</span>
          <span className="px-2 xl:px-3">Priority</span>
          <span className="px-2 xl:px-3">Status</span>
          <span className="px-2 xl:px-3">Due date</span>
          <span className="sr-only">Open task</span>
        </div>
        <div className="divide-y divide-slate-100 bg-white">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className="grid grid-cols-[minmax(0,1fr)_128px_94px_120px_122px_32px] items-center py-3.5 motion-safe:animate-pulse xl:grid-cols-[minmax(0,1fr)_180px_120px_144px_154px_44px]"
            >
              <div className="flex items-center gap-2.5 pl-4 pr-3 sm:pl-5">
                <div className="hidden h-7 w-7 shrink-0 rounded-md bg-slate-100 lg:block" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="h-4 w-48 max-w-full rounded bg-slate-100" />
                  <div className="h-3 w-24 max-w-full rounded bg-slate-100" />
                </div>
              </div>
              <div className="flex items-center gap-2 px-2 xl:px-3">
                <div className="h-7 w-7 shrink-0 rounded-md bg-slate-100" />
                <div className="h-3.5 w-16 rounded bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-5 w-16 rounded-md bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-5 w-20 rounded-full bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-3.5 w-20 rounded bg-slate-100" />
              </div>
              <div className="pl-1 pr-3 xl:pr-5">
                <div className="ml-auto h-4 w-4 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile card skeleton */}
      <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="space-y-2.5 p-3.5 motion-safe:animate-pulse"
          >
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 shrink-0 rounded-md bg-slate-100" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="h-4 w-3/4 rounded bg-slate-100" />
                <div className="h-3 w-24 rounded bg-slate-100" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-16 rounded-md bg-slate-100" />
              <div className="h-5 w-20 rounded-full bg-slate-100" />
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <div className="h-3.5 w-24 rounded bg-slate-100" />
              <div className="h-3.5 w-20 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const projectId = searchParams.get('projectId')?.trim() ?? ''

  const [page, setPage] = useState(1)
  const [prevProjectId, setPrevProjectId] = useState(projectId)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TaskStatusFilter>('')
  const [priority, setPriority] = useState<TaskPriorityFilter>('')
  const [assignedToMe, setAssignedToMe] = useState(false)
  const [dueFrom, setDueFrom] = useState('')
  const [dueTo, setDueTo] = useState('')
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)
  const [popoverAlign, setPopoverAlign] = useState<'left' | 'right'>('left')
  const [creating, setCreating] = useState(false)

  if (projectId !== prevProjectId) {
    setPrevProjectId(projectId)
    setPage(1)
  }

  const searchId = useId()
  const priorityId = useId()
  const projectFilterId = useId()
  const dueDatePopoverId = useId()
  const dueFromId = useId()
  const dueToId = useId()
  const assignedToMeId = useId()
  const createInFlightRef = useRef(false)
  const newTaskButtonRef = useRef<HTMLButtonElement>(null)
  const datePopoverContainerRef = useRef<HTMLDivElement>(null)
  const datePopoverTriggerRef = useRef<HTMLButtonElement>(null)
  const dueFromInputRef = useRef<HTMLInputElement>(null)

  const term = search.trim()
  const debouncedTerm = useDebouncedValue(term, 250)
  const [prevDebouncedTerm, setPrevDebouncedTerm] = useState(debouncedTerm)

  if (debouncedTerm !== prevDebouncedTerm) {
    setPrevDebouncedTerm(debouncedTerm)
    if (page !== 1) {
      setPage(1)
    }
  }

  const navigate = useNavigate()
  const client = useQueryClient()
  const currentUser = useAppSelector((state) => state.auth.user)

  const projectsQuery = useQuery({
    queryKey: allProjectsKey,
    queryFn: ({ signal }) => listAllProjects(signal),
    retry: shouldRetryApiQuery,
  })

  const tasksQuery = useQuery({
    queryKey: [
      ...taskListKey,
      {
        page,
        limit: TASKS_PAGE_LIMIT,
        search: debouncedTerm,
        status,
        priority,
        projectId,
        assignedToMe,
        dueFrom,
        dueTo,
      },
    ],
    queryFn: ({ signal }) =>
      listTasks(
        {
          page,
          limit: TASKS_PAGE_LIMIT,
          search: debouncedTerm,
          status,
          priority,
          projectId,
          assignedToMe,
          dueFrom,
          dueTo,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    retry: shouldRetryApiQuery,
  })

  const list = tasksQuery.data

  useEffect(() => {
    if (list && !tasksQuery.isPlaceholderData) {
      const totalPages = Math.max(1, Math.ceil(list.total / Math.max(1, list.limit)))
      if (page > totalPages) {
        setPage(totalPages)
      }
    }
  }, [list, page, tasksQuery.isPlaceholderData])

  const computePopoverAlign = (): 'left' | 'right' => {
    const trigger = datePopoverTriggerRef.current
    if (!trigger) {
      return 'left'
    }
    const rect = trigger.getBoundingClientRect()
    const popoverWidth = 288
    const viewportPadding = 16
    const fitsLeftAligned = rect.left + popoverWidth <= window.innerWidth - viewportPadding
    const fitsRightAligned = rect.right - popoverWidth >= viewportPadding
    return !fitsLeftAligned && fitsRightAligned ? 'right' : 'left'
  }

  useEffect(() => {
    if (!datePopoverOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && !datePopoverContainerRef.current?.contains(target)) {
        setDatePopoverOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDatePopoverOpen(false)
        datePopoverTriggerRef.current?.focus({ preventScroll: true })
      }
    }

    const handleResize = () => {
      setPopoverAlign(computePopoverAlign())
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [datePopoverOpen])

  const create = useMutation({
    mutationFn: createTask,
    onSuccess: (task) => {
      setCreating(false)
      client.setQueryData(taskDetailKey(task._id), task)
      const matchesDueDate = (() => {
        if (!dueFrom && !dueTo) return true
        if (!task.dueDate) return false
        const dueTime = Date.parse(task.dueDate)
        if (Number.isNaN(dueTime)) return false
        if (dueFrom && dueTime < Date.parse(`${dueFrom}T00:00:00.000Z`)) return false
        if (dueTo && dueTime > Date.parse(`${dueTo}T23:59:59.999Z`)) return false
        return true
      })()
      const matchesFilters =
        (!status || status === task.status) &&
        (!priority || priority === task.priority) &&
        (!projectId || projectId === task.project?._id) &&
        (!assignedToMe || task.assignee?._id === currentUser?._id) &&
        (!debouncedTerm || task.title.toLowerCase().includes(debouncedTerm.toLowerCase())) &&
        matchesDueDate
      if (page > 1 && matchesFilters) {
        setPage(1)
      }
      void client.invalidateQueries({ queryKey: taskListKey })
      void client.invalidateQueries({ queryKey: dashboardKey })
      toast.success('Task created.')
    },
    onError: (error) => {
      toast.error(apiError(error))
    },
    onSettled: () => {
      createInFlightRef.current = false
    },
  })

  const openCreateModal = () => {
    create.reset()
    setCreating(true)
  }

  const closeCreateModal = () => {
    if (create.isPending || createInFlightRef.current) {
      return
    }
    create.reset()
    setCreating(false)
  }

  const handleCreateTask = (payload: CreateTaskPayload) => {
    if (create.isPending || createInFlightRef.current) {
      return
    }
    createInFlightRef.current = true
    create.mutate(payload)
  }

  const accessibleProjects = projectsQuery.data ?? []
  const projectInList = Boolean(projectId) && accessibleProjects.some((item) => item._id === projectId)
  const hasDateFilter = Boolean(dueFrom || dueTo)
  const dueDateLabel = formatDueDateRangeLabel(dueFrom, dueTo)
  const activeFilterCount = [
    Boolean(term),
    Boolean(status),
    Boolean(priority),
    Boolean(projectId),
    assignedToMe,
    Boolean(dueFrom),
    Boolean(dueTo),
  ].filter(Boolean).length
  const hasFilters = activeFilterCount > 0
  const queryHasFilters = Boolean(
    debouncedTerm || status || priority || projectId || assignedToMe || dueFrom || dueTo,
  )
  const [resolvedHasFilters, setResolvedHasFilters] = useState(queryHasFilters)
  const [resolvedHasDateFilter, setResolvedHasDateFilter] = useState(hasDateFilter)

  if (list && !tasksQuery.isPlaceholderData) {
    if (resolvedHasFilters !== queryHasFilters) {
      setResolvedHasFilters(queryHasFilters)
    }
    if (resolvedHasDateFilter !== hasDateFilter) {
      setResolvedHasDateFilter(hasDateFilter)
    }
  }

  const emptyStateHasFilters = tasksQuery.isPlaceholderData ? resolvedHasFilters : hasFilters
  const emptyStateHasDateFilter = tasksQuery.isPlaceholderData
    ? resolvedHasDateFilter
    : hasDateFilter
  const filteredEmptyDescription = emptyStateHasDateFilter
    ? 'No tasks with a due date match your selected date range and filter criteria.'
    : 'No tasks match your current search or filter criteria.'

  const handleStatusChange = (nextStatus: TaskStatusFilter) => {
    if (nextStatus === status) {
      return
    }
    setStatus(nextStatus)
    setPage(1)
  }

  const updateProjectFilter = (nextProjectId: string) => {
    const nextParams = new URLSearchParams(searchParams)
    if (nextProjectId) {
      nextParams.set('projectId', nextProjectId)
    } else {
      nextParams.delete('projectId')
    }
    setSearchParams(nextParams, { replace: true })
    setPage(1)
  }

  const toggleDatePopover = () => {
    setDatePopoverOpen((open) => {
      if (!open) {
        setPopoverAlign(computePopoverAlign())
      }
      return !open
    })
  }

  const clearDateFilter = () => {
    setDueFrom('')
    setDueTo('')
    setPage(1)
    dueFromInputRef.current?.focus({ preventScroll: true })
  }

  const closeDatePopover = () => {
    setDatePopoverOpen(false)
    datePopoverTriggerRef.current?.focus({ preventScroll: true })
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('')
    setPriority('')
    setAssignedToMe(false)
    setDueFrom('')
    setDueTo('')
    setDatePopoverOpen(false)
    if (projectId) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('projectId')
      setSearchParams(nextParams, { replace: true })
    }
    setPage(1)
  }

  const handleOpenTask = (taskId: string) => {
    navigate(`/tasks/${taskId}`)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1280px] flex-1 flex-col gap-5">
      <ListingPageHeader
        title="Tasks"
        description="Manage and track tasks across your projects."
        icon={ListTodo}
        actionLabel="New task"
        actionButtonRef={newTaskButtonRef}
        onAction={openCreateModal}
      />

      <ListingSurface ariaLabel="Task list">
        {/* Status tabs */}
        <ListingStatusTabs
          ariaLabel="Filter tasks by status"
          tabs={STATUS_TABS}
          activeValue={status}
          onChange={handleStatusChange}
        />

        {/* Filter toolbar, task listing & pagination */}
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:p-5">
          <div aria-label="Filter tasks" className="shrink-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <ListingSearchInput
                id={searchId}
                label="Search tasks by title"
                placeholder="Search by title..."
                value={search}
                onChange={setSearch}
                containerClassName="relative w-full min-w-0 sm:min-w-[140px] sm:flex-1 xl:w-[152px] xl:flex-none min-[1360px]:w-[196px] min-[1440px]:w-56 2xl:w-64"
              />

              <div className="relative w-full shrink-0 sm:w-[134px]">
                <label htmlFor={projectFilterId} className="sr-only">
                  Filter by project
                </label>
                <select
                  id={projectFilterId}
                  value={projectId}
                  onChange={(event) => updateProjectFilter(event.target.value)}
                  className="block h-10 w-full appearance-none truncate rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                >
                  <option value="">All projects</option>
                  {projectId && !projectInList && (
                    <option value={projectId}>
                      {projectsQuery.isPending ? 'Loading project…' : 'Selected project'}
                    </option>
                  )}
                  {accessibleProjects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                />
              </div>

              <div className="relative w-full shrink-0 sm:w-[122px]">
                <label htmlFor={priorityId} className="sr-only">
                  Filter by priority
                </label>
                <select
                  id={priorityId}
                  value={priority}
                  onChange={(event) => {
                    setPriority(event.target.value as TaskPriorityFilter)
                    setPage(1)
                  }}
                  className="block h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                >
                  <option value="">All priorities</option>
                  {Object.entries(taskPriorities).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                />
              </div>

              <div ref={datePopoverContainerRef} className="relative w-full shrink-0 sm:w-[162px]">
                <button
                  ref={datePopoverTriggerRef}
                  type="button"
                  title={hasDateFilter ? dueDateLabel : undefined}
                  aria-haspopup="dialog"
                  aria-expanded={datePopoverOpen}
                  aria-controls={datePopoverOpen ? dueDatePopoverId : undefined}
                  aria-label={hasDateFilter ? `Due date filter: ${dueDateLabel}` : 'Filter by due date'}
                  onClick={toggleDatePopover}
                  className={`inline-flex h-10 w-full items-center justify-between gap-1 rounded-lg border px-2.5 text-sm font-medium transition-colors focus-visible:border-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/15 ${
                    hasDateFilter
                      ? datePopoverOpen
                        ? 'border-teal-700 bg-teal-50/80 text-teal-800 ring-2 ring-teal-700/15'
                        : 'border-teal-200 bg-teal-50/80 text-teal-800 hover:border-teal-300 hover:bg-teal-50'
                      : datePopoverOpen
                        ? 'border-teal-700 bg-white text-slate-700 ring-2 ring-teal-700/15'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Calendar
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={`h-4 w-4 shrink-0 ${
                        hasDateFilter ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate whitespace-nowrap tabular-nums">{dueDateLabel}</span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      datePopoverOpen ? 'rotate-180' : ''
                    } ${hasDateFilter ? 'text-teal-700' : 'text-slate-500'}`}
                  />
                </button>

                {datePopoverOpen && (
                  <div
                    id={dueDatePopoverId}
                    role="dialog"
                    aria-label="Filter by due date range"
                    className={`absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg sm:w-72 ${
                      popoverAlign === 'right'
                        ? 'sm:left-auto sm:right-0'
                        : 'sm:left-0 sm:right-auto'
                    }`}
                  >
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={dueFromId}
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          From
                        </label>
                        <input
                          ref={dueFromInputRef}
                          id={dueFromId}
                          name="dueFrom"
                          type="date"
                          value={dueFrom}
                          max={dueTo || undefined}
                          onChange={(event) => {
                            setDueFrom(event.target.value)
                            setPage(1)
                          }}
                          className={`block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                            dueFrom ? 'font-medium text-slate-800' : 'text-slate-500'
                          }`}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={dueToId}
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          To
                        </label>
                        <input
                          id={dueToId}
                          name="dueTo"
                          type="date"
                          value={dueTo}
                          min={dueFrom || undefined}
                          onChange={(event) => {
                            setDueTo(event.target.value)
                            setPage(1)
                          }}
                          className={`block h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm tabular-nums transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 ${
                            dueTo ? 'font-medium text-slate-800' : 'text-slate-500'
                          }`}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        {hasDateFilter ? (
                          <button
                            type="button"
                            onClick={clearDateFilter}
                            className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                          >
                            Clear
                          </button>
                        ) : (
                          <span />
                        )}

                        <button
                          type="button"
                          onClick={closeDatePopover}
                          className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 xl:w-auto xl:min-w-fit xl:flex-1 xl:flex-nowrap">
                <label
                  htmlFor={assignedToMeId}
                  className="inline-flex shrink-0 cursor-pointer select-none items-center gap-1.5 py-1 text-sm text-slate-700 xl:h-10 xl:py-0"
                >
                  <input
                    id={assignedToMeId}
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-teal-800 accent-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    checked={assignedToMe}
                    onChange={(event) => {
                      setAssignedToMe(event.target.checked)
                      setPage(1)
                    }}
                  />
                  <span className="whitespace-nowrap">Assigned to me</span>
                </label>

                <div className="flex items-center gap-2">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="whitespace-nowrap rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                      Clear filters ({activeFilterCount})
                    </button>
                  )}

                  {list && <ListingCountBadge total={list.total} singular="task" />}
                </div>
              </div>
            </div>

            {projectsQuery.isError && (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 text-xs text-red-700"
              >
                <AlertCircle aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                <span>Could not load all projects for filtering.</span>
                <button
                  type="button"
                  className="cursor-pointer font-medium transition-colors hover:text-red-900"
                  onClick={() => void projectsQuery.refetch()}
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          {tasksQuery.isPending ? (
            <TasksListSkeleton />
          ) : tasksQuery.isError && !list ? (
            <ListingLoadError
              title="Could not load tasks"
              message={apiError(tasksQuery.error)}
              isFetching={tasksQuery.isFetching}
              onRetry={() => void tasksQuery.refetch()}
            />
          ) : list ? (
            <>
              {tasksQuery.isError && (
                <ListingRefreshError
                  prefix="Could not refresh tasks"
                  message={apiError(tasksQuery.error)}
                  isFetching={tasksQuery.isFetching}
                  onRetry={() => void tasksQuery.refetch()}
                />
              )}

              {list.total === 0 ? (
                <div
                  className={`transition-opacity duration-150 ${
                    tasksQuery.isPlaceholderData ? 'opacity-60' : ''
                  }`}
                >
                  <ListingEmptyState
                    hasFilters={emptyStateHasFilters}
                    emptyIcon={ListTodo}
                    filteredTitle="No matching tasks"
                    emptyTitle="No tasks yet"
                    filteredDescription={filteredEmptyDescription}
                    emptyDescription="Create your first task to start tracking work across your projects."
                    createLabel="New task"
                    onClearFilters={clearFilters}
                    onCreate={openCreateModal}
                  />
                </div>
              ) : !list.tasks.length ? (
                <TasksListSkeleton />
              ) : (
                <>
                  <div
                    className={`flex-1 transition-opacity duration-150 ${tasksQuery.isPlaceholderData ? 'opacity-60' : ''
                      }`}
                  >
                    {/* Desktop & tablet table */}
                    <div className="hidden overflow-x-auto rounded-lg border border-slate-200/80 md:block">
                      <table className="w-full table-fixed border-collapse text-left">
                        <thead>
                          <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                            <th scope="col" className="py-2.5 pl-4 pr-3 font-medium sm:pl-5">
                              Task name
                            </th>
                            <th
                              scope="col"
                              className="w-[128px] px-2 py-2.5 font-medium xl:w-[180px] xl:px-3"
                            >
                              Assignee
                            </th>
                            <th
                              scope="col"
                              className="w-[94px] px-2 py-2.5 font-medium xl:w-[120px] xl:px-3"
                            >
                              Priority
                            </th>
                            <th
                              scope="col"
                              className="w-[120px] px-2 py-2.5 font-medium xl:w-[144px] xl:px-3"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="w-[122px] px-2 py-2.5 font-medium xl:w-[154px] xl:px-3"
                            >
                              Due date
                            </th>
                            <th
                              scope="col"
                              className="w-[32px] py-2.5 pl-1 pr-3 font-medium xl:w-[44px] xl:pr-5"
                            >
                              <span className="sr-only">Open task</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {list.tasks.map((task) => (
                            <TaskTableRow
                              key={task._id}
                              task={task}
                              onOpen={handleOpenTask}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white md:hidden">
                      {list.tasks.map((task) => (
                        <TaskMobileCard key={task._id} task={task} />
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto border-t border-slate-100 pt-3.5">
                    <Pagination
                      page={page}
                      limit={list.limit}
                      total={list.total}
                      itemLabel="task"
                      bordered={false}
                      onChange={handlePageChange}
                    />
                  </div>
                </>
              )}
            </>
          ) : null}
        </div>
      </ListingSurface>

      {creating && (
        <CreateTaskModal
          projects={accessibleProjects}
          projectsLoading={projectsQuery.isPending}
          projectsError={projectsQuery.isError ? apiError(projectsQuery.error) : null}
          onRetryProjects={() => void projectsQuery.refetch()}
          defaultProjectId={projectInList ? projectId : ''}
          pending={create.isPending}
          serverError={create.error}
          fallbackFocusRef={newTaskButtonRef}
          onSubmit={handleCreateTask}
          onClose={closeCreateModal}
        />
      )}
    </div>
  )
}
