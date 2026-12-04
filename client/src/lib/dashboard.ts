import axios from 'axios'
import { api, type ApiSuccessResponse } from './api'
import { formatTaskDueDate, type TaskPriority, type TaskStatus } from './tasks'

export interface DashboardEntityRef {
  _id: string
  name: string
}

export interface DashboardTaskRef {
  _id: string
  title: string
}

export interface DashboardCounts {
  projects: number
  tasks: number
  pending: number
  inProgress: number
  completed: number
  overdue: number
  assignedToMe: number
}

export interface DashboardAssignedTask {
  _id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  project: DashboardEntityRef
}

export interface DashboardUpcomingDeadline {
  _id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
  project: DashboardEntityRef
}

export interface DashboardCommentActivity {
  type: 'comment'
  createdAt: string
  actor: DashboardEntityRef
  task: DashboardTaskRef
  project: DashboardEntityRef
  content: string
}

export interface DashboardStatusChangeActivity {
  type: 'status_change'
  createdAt: string
  actor: DashboardEntityRef
  task: DashboardTaskRef
  project: DashboardEntityRef
  fromStatus: TaskStatus
  toStatus: TaskStatus
}

export type DashboardActivityEvent =
  | DashboardCommentActivity
  | DashboardStatusChangeActivity

export interface DashboardData {
  counts: DashboardCounts
  assignedTasks: DashboardAssignedTask[]
  upcomingDeadlines: DashboardUpcomingDeadline[]
  recentActivity: DashboardActivityEvent[]
}

export const dashboardKey = ['dashboard'] as const

function getClientTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

export async function getDashboard(signal?: AbortSignal): Promise<DashboardData> {
  const tz = getClientTimeZone()
  const tzOffset = new Date().getTimezoneOffset()
  const { data } = await api.get<ApiSuccessResponse<DashboardData>>('/dashboard', {
    params: {
      ...(tz ? { tz } : {}),
      tzOffset,
    },
    signal,
  })
  return data.data
}

export function shouldRetryDashboard(failureCount: number, error: unknown): boolean {
  if (
    axios.isAxiosError(error) &&
    error.response &&
    error.response.status >= 400 &&
    error.response.status < 500
  ) {
    return false
  }
  return failureCount < 1
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/
const MS_PER_DAY = 86_400_000

export function isDashboardTaskOverdue(
  task: Pick<DashboardAssignedTask, 'dueDate' | 'status'>,
  nowMs = Date.now(),
): boolean {
  if (!task.dueDate || task.status === 'completed') {
    return false
  }
  const parsed = Date.parse(task.dueDate)
  if (Number.isNaN(parsed)) {
    return false
  }
  if (task.dueDate.endsWith('T00:00:00.000Z') || DATE_ONLY_REGEX.test(task.dueDate)) {
    const now = new Date(nowMs)
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    return task.dueDate.slice(0, 10) < localToday
  }
  return parsed < nowMs
}

export function formatDashboardDueDate(dueDate: string | null): string {
  if (!dueDate) {
    return 'No due date'
  }
  return formatTaskDueDate(dueDate)
}

const shortUtcDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const shortLocalDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
})

export interface UpcomingDeadlineDisplay {
  relativeLabel: string
  shortDate: string | null
  fullDate: string
  isToday: boolean
}

export function formatUpcomingDeadline(
  dueDate: string,
  nowMs = Date.now(),
): UpcomingDeadlineDisplay {
  const parsed = new Date(dueDate)
  if (Number.isNaN(parsed.getTime())) {
    return {
      relativeLabel: dueDate,
      shortDate: null,
      fullDate: dueDate,
      isToday: false,
    }
  }

  const isDateOnly = dueDate.endsWith('T00:00:00.000Z') || DATE_ONLY_REGEX.test(dueDate)
  const now = new Date(nowMs)
  const todayUtcMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())

  let dueDayUtcMs: number
  if (isDateOnly) {
    const [year, month, day] = dueDate.slice(0, 10).split('-').map(Number)
    dueDayUtcMs = Date.UTC(year, month - 1, day)
  } else {
    dueDayUtcMs = Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
  }

  const daysUntil = Math.round((dueDayUtcMs - todayUtcMs) / MS_PER_DAY)
  const fullDate = formatTaskDueDate(dueDate)
  const shortDate = isDateOnly
    ? shortUtcDateFormatter.format(parsed)
    : shortLocalDateFormatter.format(parsed)

  if (daysUntil === 0) {
    return { relativeLabel: 'Today', shortDate, fullDate, isToday: true }
  }
  if (daysUntil === 1) {
    return { relativeLabel: 'Tomorrow', shortDate, fullDate, isToday: false }
  }
  if (daysUntil > 1) {
    return { relativeLabel: `In ${daysUntil} days`, shortDate, fullDate, isToday: false }
  }

  return { relativeLabel: fullDate, shortDate: null, fullDate, isToday: false }
}
