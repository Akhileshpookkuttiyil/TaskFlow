import axios from 'axios'
import { api, type ApiSuccessResponse } from './api'
import type { ProjectDetail } from './projects'

export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i

export const taskStatuses = {
  pending: 'Pending',
  'in-progress': 'In progress',
  completed: 'Completed',
} as const

export type TaskStatus = keyof typeof taskStatuses
export type TaskStatusFilter = '' | TaskStatus

export const taskPriorities = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
} as const

export type TaskPriority = keyof typeof taskPriorities
export type TaskPriorityFilter = '' | TaskPriority

export interface TaskProjectRef {
  _id: string
  name: string
}

export interface TaskUserRef {
  _id: string
  name: string
  email: string
}

export interface TaskAttachment {
  _id: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  uploadedBy: TaskUserRef | null
  uploadedAt: string
}

export interface Task {
  _id: string
  title: string
  description: string
  project: TaskProjectRef | null
  assignee: TaskUserRef | null
  createdBy: TaskUserRef
  priority: TaskPriority
  status: TaskStatus
  dueDate: string | null
  attachments?: TaskAttachment[]
  createdAt: string
  updatedAt: string
}

export interface TaskListResponse {
  tasks: Task[]
  total: number
  page: number
  limit: number
}

export interface ListTasksParams {
  page: number
  limit?: number
  search?: string
  status?: TaskStatusFilter
  priority?: TaskPriorityFilter
  projectId?: string
  assignedToMe?: boolean
  dueFrom?: string
  dueTo?: string
}

export interface CreateTaskPayload {
  projectId: string
  title: string
  description: string
  priority: TaskPriority
  status: TaskStatus
  dueDate: string | null
  assignee: string | null
}

export interface UpdateTaskPayload {
  title?: string
  description?: string
  priority?: TaskPriority
  status?: TaskStatus
  dueDate?: string | null
  assignee?: string | null
}

export interface EligibleAssignee {
  _id: string
  name: string
  email: string
  isOwner: boolean
}

export interface TaskComment {
  _id: string
  task: string
  author: TaskUserRef | null
  content: string
  createdAt: string
  updatedAt: string
}

export interface TaskStatusHistoryEntry {
  _id: string
  fromStatus: TaskStatus
  toStatus: TaskStatus
  changedBy: TaskUserRef | null
  createdAt: string
}

export const taskListKey = ['tasks', 'list'] as const
export const taskDetailKey = (id: string) => ['tasks', 'detail', id] as const
export const taskCommentsKey = (id: string) => ['tasks', 'comments', id] as const
export const taskHistoryKey = (id: string) => ['tasks', 'history', id] as const

export async function listTasks(params: ListTasksParams, signal?: AbortSignal) {
  const dueFrom = params.dueFrom?.trim() || undefined
  const dueTo = params.dueTo?.trim() || undefined
  const { data } = await api.get<ApiSuccessResponse<TaskListResponse>>('/tasks', {
    params: {
      page: params.page,
      limit: params.limit ?? 10,
      search: params.search || undefined,
      status: params.status || undefined,
      priority: params.priority || undefined,
      projectId: params.projectId || undefined,
      assignedToMe: params.assignedToMe ? 'true' : undefined,
      dueFrom,
      dueTo,
    },
    signal,
  })
  return data.data
}

export async function getTask(id: string, signal?: AbortSignal) {
  const { data } = await api.get<ApiSuccessResponse<{ task: Task }>>(`/tasks/${id}`, { signal })
  return data.data.task
}

export async function createTask(payload: CreateTaskPayload) {
  const { data } = await api.post<ApiSuccessResponse<{ task: Task }>>('/tasks', payload)
  return data.data.task
}

export async function updateTask(id: string, payload: UpdateTaskPayload) {
  const { data } = await api.patch<ApiSuccessResponse<{ task: Task }>>(`/tasks/${id}`, payload)
  return data.data.task
}

export async function updateTaskStatus(id: string, status: TaskStatus) {
  const { data } = await api.patch<ApiSuccessResponse<{ task: Task }>>(`/tasks/${id}`, { status })
  return data.data.task
}

export const deleteTask = (id: string) => api.delete(`/tasks/${id}`)

export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024
export const ALLOWED_ATTACHMENT_ACCEPT =
  '.pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx'

export async function uploadTaskAttachment(taskId: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post<ApiSuccessResponse<{ attachment: TaskAttachment }>>(
    `/tasks/${taskId}/attachments`,
    formData,
    { timeout: 30000 },
  )
  return data.data.attachment
}

export async function downloadTaskAttachment(
  taskId: string,
  attachmentId: string,
  originalName: string,
) {
  try {
    const response = await api.get<Blob>(
      `/tasks/${taskId}/attachments/${attachmentId}/download`,
      { responseType: 'blob', timeout: 30000 },
    )
    const blobUrl = URL.createObjectURL(response.data)
    try {
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = originalName
      document.body.appendChild(link)
      link.click()
      link.remove()
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
    }
  } catch (error) {
    let serverMessage: string | undefined
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      try {
        const parsed = JSON.parse(await error.response.data.text()) as {
          error?: { message?: string }
        }
        serverMessage = parsed.error?.message
      } catch {
        // Non-JSON blob error; fall back to original error
      }
    }
    if (serverMessage) {
      throw new Error(serverMessage)
    }
    throw error
  }
}

export const deleteTaskAttachment = (taskId: string, attachmentId: string) =>
  api.delete(`/tasks/${taskId}/attachments/${attachmentId}`)

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export async function listTaskComments(id: string, signal?: AbortSignal) {
  const { data } = await api.get<ApiSuccessResponse<{ comments: TaskComment[] }>>(
    `/tasks/${id}/comments`,
    { signal },
  )
  return data.data.comments
}

export async function createTaskComment(id: string, content: string) {
  const { data } = await api.post<ApiSuccessResponse<{ comment: TaskComment }>>(
    `/tasks/${id}/comments`,
    { content },
  )
  return data.data.comment
}

export async function listTaskHistory(id: string, signal?: AbortSignal) {
  const { data } = await api.get<ApiSuccessResponse<{ history: TaskStatusHistoryEntry[] }>>(
    `/tasks/${id}/history`,
    { signal },
  )
  return data.data.history
}

export function getEligibleAssignees(project: ProjectDetail | undefined): EligibleAssignee[] {
  if (!project) {
    return []
  }

  const seen = new Set<string>()
  const assignees: EligibleAssignee[] = []

  const add = (user: TaskUserRef, isOwner: boolean) => {
    if (seen.has(user._id)) {
      return
    }
    seen.add(user._id)
    assignees.push({
      _id: user._id,
      name: user.name,
      email: user.email,
      isOwner,
    })
  }

  add(project.owner, true)
  for (const member of project.members) {
    add(member, false)
  }

  return assignees
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/
const UTC_MIDNIGHT_ISO_REGEX = /^\d{4}-\d{2}-\d{2}T00:00:00(?:\.000)?Z$/

export function isDateOnlyDueDate(dueDate: string): boolean {
  return DATE_ONLY_REGEX.test(dueDate) || UTC_MIDNIGHT_ISO_REGEX.test(dueDate)
}

export function isValidDateInput(value: string): boolean {
  if (!DATE_ONLY_REGEX.test(value)) {
    return false
  }
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  )
}

export function toDateInputValue(dueDate: string | null): string {
  if (!dueDate) {
    return ''
  }
  if (isDateOnlyDueDate(dueDate)) {
    const ymd = dueDate.slice(0, 10)
    return isValidDateInput(ymd) ? ymd : ''
  }
  const parsed = new Date(dueDate)
  if (Number.isNaN(parsed.getTime())) {
    return ''
  }
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function localTodayYmd(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isTaskOverdue(task: Pick<Task, 'dueDate' | 'status'>): boolean {
  if (!task.dueDate || task.status === 'completed') {
    return false
  }
  const parsed = new Date(task.dueDate)
  if (Number.isNaN(parsed.getTime())) {
    return false
  }
  if (isDateOnlyDueDate(task.dueDate)) {
    return task.dueDate.slice(0, 10) < localTodayYmd()
  }
  return parsed.getTime() < Date.now()
}

const utcDateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const localDateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const commentTimestampFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatCommentTimestamp(timestamp: string): string {
  const parsed = new Date(timestamp)
  if (Number.isNaN(parsed.getTime())) {
    return timestamp
  }
  return commentTimestampFormatter.format(parsed)
}

export function formatTaskDueDate(dueDate: string | null): string {
  if (!dueDate) {
    return 'No deadline'
  }
  const parsed = new Date(dueDate)
  if (Number.isNaN(parsed.getTime())) {
    return dueDate
  }
  if (isDateOnlyDueDate(dueDate)) {
    return utcDateFormatter.format(parsed)
  }
  return localDateFormatter.format(parsed)
}

export function statusBadgeClass(status: TaskStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200'
    case 'in-progress':
      return 'bg-sky-50 text-sky-800 border border-sky-200'
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200'
  }
}

export function priorityBadgeClass(priority: TaskPriority): string {
  switch (priority) {
    case 'high':
      return 'bg-rose-50 text-rose-800 border border-rose-200'
    case 'medium':
      return 'bg-amber-50 text-amber-800 border border-amber-200'
    default:
      return 'bg-slate-100 text-slate-600 border border-slate-200'
  }
}
