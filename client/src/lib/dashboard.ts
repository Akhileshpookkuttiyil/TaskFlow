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
  recentActivity: DashboardActivityEvent[]
}

export const dashboardKey = ['dashboard'] as const

export async function getDashboard(signal?: AbortSignal): Promise<DashboardData> {
  const { data } = await api.get<ApiSuccessResponse<DashboardData>>('/dashboard', { signal })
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

export function isDashboardTaskOverdue(
  task: Pick<DashboardAssignedTask, 'dueDate' | 'status'>,
  nowMs = Date.now(),
): boolean {
  if (!task.dueDate || task.status === 'completed') {
    return false
  }
  const parsed = Date.parse(task.dueDate)
  return !Number.isNaN(parsed) && parsed < nowMs
}

export function formatDashboardDueDate(dueDate: string | null): string {
  if (!dueDate) {
    return 'No due date'
  }
  return formatTaskDueDate(dueDate)
}
