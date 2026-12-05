import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  File,
  FileSpreadsheet,
  FileText,
  Folder,
  Image as ImageIcon,
  ListTodo,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Trash2,
  Upload,
  User,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useParams } from 'react-router'
import { DeleteConfirmation } from '../components/DeleteConfirmation'
import { EditTaskModal } from '../components/EditTaskModal'
import { apiError, shouldRetryApiQuery } from '../lib/api'
import { dashboardKey } from '../lib/dashboard'
import { detailKey as projectDetailKey, getProject } from '../lib/projects'
import {
  ALLOWED_ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_SIZE,
  createTaskComment,
  deleteTask,
  deleteTaskAttachment,
  downloadTaskAttachment,
  formatCommentTimestamp,
  formatFileSize,
  formatTaskDueDate,
  getTask,
  isTaskOverdue,
  listTaskComments,
  listTaskHistory,
  taskCommentsKey,
  taskDetailKey,
  taskHistoryKey,
  taskListKey,
  taskPriorities,
  taskStatuses,
  updateTask,
  updateTaskStatus,
  uploadTaskAttachment,
  type TaskAttachment,
  type TaskComment,
  type TaskPriority,
  type TaskStatus,
  type TaskUserRef,
  type UpdateTaskPayload,
} from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

const TASK_STATUS_OPTIONS = Object.entries(taskStatuses) as Array<[TaskStatus, string]>

const TASK_STATUS_META: Record<
  TaskStatus,
  {
    label: string
    badgeClass: string
    interactiveClass: string
    dotClass: string
    iconClass: string
  }
> = {
  pending: {
    label: taskStatuses.pending,
    badgeClass: 'border-slate-200/90 bg-slate-50 text-slate-600',
    interactiveClass: 'hover:border-slate-300 hover:bg-slate-100/70',
    dotClass: 'bg-slate-400',
    iconClass: 'text-slate-500',
  },
  'in-progress': {
    label: taskStatuses['in-progress'],
    badgeClass: 'border-sky-200/80 bg-sky-50/75 text-sky-700',
    interactiveClass: 'hover:border-sky-300/90 hover:bg-sky-50',
    dotClass: 'bg-sky-500',
    iconClass: 'text-sky-600',
  },
  completed: {
    label: taskStatuses.completed,
    badgeClass: 'border-emerald-200/80 bg-emerald-50/75 text-emerald-700',
    interactiveClass: 'hover:border-emerald-300/90 hover:bg-emerald-50',
    dotClass: 'bg-emerald-500',
    iconClass: 'text-emerald-600',
  },
}

const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string; dotClass: string }
> = {
  low: {
    label: taskPriorities.low,
    badgeClass: 'border-slate-200/80 bg-slate-50 text-slate-600',
    dotClass: 'bg-slate-400',
  },
  medium: {
    label: taskPriorities.medium,
    badgeClass: 'border-amber-200/80 bg-amber-50/75 text-amber-700',
    dotClass: 'bg-amber-500',
  },
  high: {
    label: taskPriorities.high,
    badgeClass: 'border-rose-200/80 bg-rose-50/75 text-rose-700',
    dotClass: 'bg-rose-500',
  },
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl'

const AVATAR_SIZE_CLASS: Record<AvatarSize, { container: string; icon: string }> = {
  sm: { container: 'h-6 w-6 text-[10px]', icon: 'h-3 w-3' },
  md: { container: 'h-7 w-7 text-[11px]', icon: 'h-3.5 w-3.5' },
  lg: { container: 'h-8 w-8 text-xs', icon: 'h-4 w-4' },
  xl: { container: 'h-9 w-9 text-xs', icon: 'h-4 w-4' },
}

function UserAvatar({
  user,
  accentTeal = false,
  size = 'md',
}: {
  user: TaskUserRef | null
  accentTeal?: boolean
  size?: AvatarSize
}) {
  const sizeMeta = AVATAR_SIZE_CLASS[size]

  if (!user) {
    return (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-full border border-dashed border-slate-200 bg-slate-50 text-slate-400 ${sizeMeta.container}`}
      >
        <User className={sizeMeta.icon} strokeWidth={1.75} />
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full border font-medium tracking-tight ${sizeMeta.container} ${
        accentTeal
          ? 'border-teal-200/75 bg-teal-50 text-teal-800'
          : 'border-slate-200/80 bg-slate-100 text-slate-600'
      }`}
    >
      {getUserInitials(user.name)}
    </span>
  )
}

function StatusPill({ status, compact = false }: { status: TaskStatus; compact?: boolean }) {
  const meta = TASK_STATUS_META[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-medium leading-4 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'h-7 px-2.5 text-xs'
      } ${meta.badgeClass}`}
    >
      {!compact && (
        <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} />
      )}
      <span>{meta.label}</span>
    </span>
  )
}

function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  const meta = TASK_PRIORITY_META[priority]
  return (
    <span
      className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium leading-4 ${meta.badgeClass}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  )
}

function AttachmentFileIcon({ mimeType }: { mimeType: string }) {
  const className = 'h-4 w-4 shrink-0 text-slate-500'
  if (mimeType.startsWith('image/')) {
    return <ImageIcon aria-hidden="true" strokeWidth={1.75} className={className} />
  }
  if (
    mimeType.includes('spreadsheet') ||
    mimeType.includes('excel') ||
    mimeType.includes('csv')
  ) {
    return <FileSpreadsheet aria-hidden="true" strokeWidth={1.75} className={className} />
  }
  if (
    mimeType === 'application/pdf' ||
    mimeType.startsWith('text/') ||
    mimeType.includes('word')
  ) {
    return <FileText aria-hidden="true" strokeWidth={1.75} className={className} />
  }
  return <File aria-hidden="true" strokeWidth={1.75} className={className} />
}

interface TaskAttachmentsCardProps {
  attachments: TaskAttachment[]
  canUpload: boolean
  canDeleteAttachment: (attachment: TaskAttachment) => boolean
  uploading: boolean
  uploadError: string | null
  downloadingId: string | null
  deletingId: string | null
  disabled: boolean
  onSelectFile: (file: File) => void
  onDownload: (attachment: TaskAttachment) => void
  onDelete: (attachment: TaskAttachment) => void
}

function TaskAttachmentsCard({
  attachments,
  canUpload,
  canDeleteAttachment,
  uploading,
  uploadError,
  downloadingId,
  deletingId,
  disabled,
  onSelectFile,
  onDownload,
  onDelete,
}: TaskAttachmentsCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) {
      onSelectFile(file)
    }
  }

  return (
    <section
      aria-label="Attachments"
      className="min-w-0 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-baseline gap-1.5 text-base font-semibold tracking-tight text-slate-900">
          <span>Attachments</span>
          <span className="text-sm font-normal tabular-nums text-slate-500">
            ({attachments.length})
          </span>
        </h2>

        {canUpload && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={ALLOWED_ATTACHMENT_ACCEPT}
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              disabled={uploading || disabled}
              aria-busy={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload
                aria-hidden="true"
                strokeWidth={1.75}
                className="h-3.5 w-3.5 shrink-0 text-slate-500"
              />
              <span>{uploading ? 'Uploading…' : 'Upload file'}</span>
            </button>
          </>
        )}
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/75 px-3.5 py-2 text-xs text-red-800"
        >
          <AlertCircle
            aria-hidden="true"
            strokeWidth={1.75}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
          />
          <span className="min-w-0 break-words">{uploadError}</span>
        </div>
      )}

      <div className="mt-4">
        {attachments.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {attachments.map((attachment) => {
              const isDownloading = downloadingId === attachment._id
              const isDeleting = deletingId === attachment._id
              const rowBusy = isDownloading || isDeleting || disabled

              return (
                <li
                  key={attachment._id}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50">
                      <AttachmentFileIcon mimeType={attachment.mimeType} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        title={attachment.originalName}
                        className="truncate text-sm font-medium leading-snug text-slate-900"
                      >
                        {attachment.originalName}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs leading-snug tabular-nums text-slate-500">
                        <span>{formatFileSize(attachment.size)}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <time dateTime={attachment.uploadedAt}>
                          {formatCommentTimestamp(attachment.uploadedAt)}
                        </time>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={rowBusy}
                      aria-busy={isDownloading}
                      onClick={() => onDownload(attachment)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Download
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="h-3.5 w-3.5 shrink-0 text-slate-500"
                      />
                      <span>{isDownloading ? 'Downloading…' : 'Download'}</span>
                    </button>

                    {canDeleteAttachment(attachment) && (
                      <button
                        type="button"
                        disabled={rowBusy}
                        aria-busy={isDeleting}
                        onClick={() => onDelete(attachment)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="h-3.5 w-3.5 shrink-0"
                        />
                        <span>{isDeleting ? 'Deleting…' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-slate-200/90 bg-slate-50/50 px-4 py-4 text-sm text-slate-400">
            <Paperclip
              aria-hidden="true"
              strokeWidth={1.75}
              className="h-4 w-4 shrink-0 text-slate-400"
            />
            <span>No attachments yet.</span>
          </div>
        )}
      </div>
    </section>
  )
}

function TaskDetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <p role="status" className="sr-only">
        Loading task…
      </p>

      <div className="space-y-2.5 motion-safe:animate-pulse">
        <div className="flex items-center gap-2">
          <div className="h-3.5 w-14 rounded bg-slate-200/80" />
          <div className="h-3.5 w-3 rounded bg-slate-200/60" />
          <div className="h-3.5 w-20 rounded bg-slate-200/80" />
          <div className="h-3.5 w-3 rounded bg-slate-200/60" />
          <div className="h-3.5 w-28 rounded bg-slate-200/80" />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-200/75" />
            <div className="h-6 w-48 max-w-full rounded bg-slate-200/80" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-9 w-24 rounded-lg bg-slate-200/75" />
            <div className="h-9 w-9 rounded-lg bg-slate-200/75" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className={`px-4 py-3.5 motion-safe:animate-pulse sm:px-5 sm:py-4 ${
                index < 2
                  ? 'border-b border-slate-100 md:border-b-0'
                  : index === 2
                    ? 'border-b border-slate-100 min-[360px]:border-b-0'
                    : ''
              } ${index % 2 === 0 ? 'min-[360px]:border-r min-[360px]:border-slate-100 md:border-r-0' : ''} ${
                index > 0 ? 'md:border-l md:border-slate-100' : ''
              }`}
            >
              <div className="h-3 w-14 rounded bg-slate-100" />
              <div className="mt-2.5 h-6 w-24 rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_276px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] motion-safe:animate-pulse sm:px-6">
            <div className="h-5 w-24 rounded bg-slate-100" />
            <div className="mt-3 space-y-2">
              <div className="h-4 w-3/4 rounded bg-slate-100" />
              <div className="h-4 w-1/2 rounded bg-slate-100" />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] motion-safe:animate-pulse sm:px-6">
            <div className="h-5 w-28 rounded bg-slate-100" />
            <div className="mt-4 flex items-start gap-3">
              <div className="h-8 w-8 shrink-0 rounded-full bg-slate-100" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="h-3.5 w-24 rounded bg-slate-100" />
                  <div className="h-3 w-28 rounded bg-slate-100" />
                </div>
                <div className="h-4 w-2/3 rounded bg-slate-100" />
              </div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="h-3.5 w-24 rounded bg-slate-100" />
              <div className="mt-2 h-20 w-full rounded-lg bg-slate-100" />
              <div className="mt-3 flex justify-end">
                <div className="h-9 w-28 rounded-lg bg-slate-100" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] motion-safe:animate-pulse">
            <div className="h-5 w-32 rounded bg-slate-100" />
            <div className="mt-4 space-y-4">
              <div className="space-y-2">
                <div className="h-3 w-12 rounded bg-slate-100" />
                <div className="h-4 w-28 rounded bg-slate-100" />
              </div>
              <div className="border-t border-slate-100 pt-4">
                <div className="h-3 w-16 rounded bg-slate-100" />
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-slate-100" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-24 rounded bg-slate-100" />
                    <div className="h-3 w-36 rounded bg-slate-100" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] motion-safe:animate-pulse">
            <div className="h-5 w-28 rounded bg-slate-100" />
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="h-5 w-20 rounded-full bg-slate-100" />
                <div className="h-5 w-20 rounded-full bg-slate-100" />
              </div>
              <div className="h-3.5 w-36 rounded bg-slate-100" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TaskDetailPage() {
  const { id = '' } = useParams()
  return <TaskDetail key={id} id={id} />
}

function TaskDetail({ id }: { id: string }) {
  const user = useAppSelector((state) => state.auth.user)

  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentValidationError, setCommentValidationError] = useState<string | null>(null)
  const [attachmentUploadError, setAttachmentUploadError] = useState<string | null>(null)
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<string | null>(null)
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<string | null>(null)
  const [pendingDeleteAttachment, setPendingDeleteAttachment] = useState<TaskAttachment | null>(
    null,
  )

  const deletedRef = useRef(false)
  const commentSubmittingRef = useRef(false)
  const editTaskInFlightRef = useRef(false)
  const statusUpdateInFlightRef = useRef(false)
  const deleteTaskInFlightRef = useRef(false)
  const deleteAttachmentInFlightRef = useRef(false)
  const editTaskButtonRef = useRef<HTMLButtonElement>(null)
  const actionsMenuContainerRef = useRef<HTMLDivElement>(null)
  const actionsButtonRef = useRef<HTMLButtonElement>(null)
  const deleteMenuItemRef = useRef<HTMLButtonElement>(null)

  const statusSelectId = useId()
  const commentInputId = useId()
  const actionsMenuId = useId()
  const navigate = useNavigate()
  const client = useQueryClient()

  const taskQuery = useQuery({
    queryKey: taskDetailKey(id),
    queryFn: ({ signal }) => getTask(id, signal),
    enabled: Boolean(id) && !deleted,
    retry: shouldRetryApiQuery,
  })

  const task = taskQuery.data
  const projectId = task?.project?._id ?? ''

  const projectQuery = useQuery({
    queryKey: projectDetailKey(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
    enabled: Boolean(projectId) && !deleted,
    retry: shouldRetryApiQuery,
  })

  const project = projectQuery.data

  const commentsQuery = useQuery({
    queryKey: taskCommentsKey(id),
    queryFn: ({ signal }) => listTaskComments(id, signal),
    enabled: Boolean(id && task) && !taskQuery.isError && !deleted,
    retry: shouldRetryApiQuery,
  })

  const comments = commentsQuery.data

  const historyQuery = useQuery({
    queryKey: taskHistoryKey(id),
    queryFn: ({ signal }) => listTaskHistory(id, signal),
    enabled: Boolean(id && task) && !taskQuery.isError && !deleted,
    retry: shouldRetryApiQuery,
  })

  const history = historyQuery.data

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

  const onError = (error: unknown) => toast.error(apiError(error))

  const editMutation = useMutation({
    mutationFn: (payload: UpdateTaskPayload) => updateTask(id, payload),
    onError,
    onSuccess: (updatedTask) => {
      setEditing(false)
      client.setQueryData(taskDetailKey(id), updatedTask)
      void client.invalidateQueries({ queryKey: taskListKey })
      void client.invalidateQueries({ queryKey: dashboardKey })
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskHistoryKey(id) })
      }
      toast.success('Task updated.')
    },
    onSettled: () => {
      editTaskInFlightRef.current = false
    },
  })

  const openEditTaskModal = () => {
    setActionsMenuOpen(false)
    editMutation.reset()
    setEditing(true)
  }

  const closeEditTaskModal = () => {
    if (editMutation.isPending || editTaskInFlightRef.current) {
      return
    }
    editMutation.reset()
    setEditing(false)
  }

  const handleEditTask = (payload: UpdateTaskPayload) => {
    if (editMutation.isPending || editTaskInFlightRef.current) {
      return
    }
    if (Object.keys(payload).length === 0) {
      closeEditTaskModal()
      toast('No changes to save.')
      return
    }
    editTaskInFlightRef.current = true
    editMutation.mutate(payload)
  }

  const statusMutation = useMutation({
    mutationFn: (status: TaskStatus) => updateTaskStatus(id, status),
    onError,
    onSuccess: (updatedTask) => {
      client.setQueryData(taskDetailKey(id), updatedTask)
      void client.invalidateQueries({ queryKey: taskListKey })
      void client.invalidateQueries({ queryKey: dashboardKey })
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskHistoryKey(id) })
      }
      toast.success('Task status updated.')
    },
    onSettled: () => {
      statusUpdateInFlightRef.current = false
    },
  })

  const createCommentMutation = useMutation({
    mutationFn: (content: string) => createTaskComment(id, content),
    onError,
    onSuccess: (createdComment) => {
      setCommentDraft('')
      setCommentValidationError(null)
      toast.success('Comment posted.')
      if (!deletedRef.current) {
        client.setQueryData<TaskComment[]>(taskCommentsKey(id), (previous) => {
          if (!previous) {
            return [createdComment]
          }
          if (previous.some((item) => item._id === createdComment._id)) {
            return previous
          }
          return [...previous, createdComment]
        })
        void client.invalidateQueries({ queryKey: taskCommentsKey(id) })
        void client.invalidateQueries({ queryKey: dashboardKey })
      }
    },
    onSettled: () => {
      commentSubmittingRef.current = false
    },
  })

  const uploadAttachmentMutation = useMutation({
    mutationFn: (file: File) => uploadTaskAttachment(id, file),
    onError: (error) => {
      const message = apiError(error)
      setAttachmentUploadError(message)
      toast.error(message)
    },
    onSuccess: () => {
      setAttachmentUploadError(null)
      toast.success('File uploaded.')
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskDetailKey(id) })
      }
    },
  })

  const deleteAttachmentMutation = useMutation({
    mutationFn: (attachmentId: string) => deleteTaskAttachment(id, attachmentId),
    onError: (error) => {
      setPendingDeleteAttachment(null)
      onError(error)
    },
    onSuccess: () => {
      setPendingDeleteAttachment(null)
      toast.success('Attachment deleted.')
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskDetailKey(id) })
      }
    },
    onSettled: () => {
      deleteAttachmentInFlightRef.current = false
      setDeletingAttachmentId(null)
    },
  })

  const handleUploadAttachment = (file: File) => {
    if (deletedRef.current || uploadAttachmentMutation.isPending || removeMutation.isPending) {
      return
    }
    if (file.size > MAX_ATTACHMENT_SIZE) {
      const message = 'File size must be 5 MB or less'
      setAttachmentUploadError(message)
      toast.error(message)
      return
    }
    setAttachmentUploadError(null)
    uploadAttachmentMutation.mutate(file)
  }

  const handleDownloadAttachment = async (attachment: TaskAttachment) => {
    if (downloadingAttachmentId || deletedRef.current) {
      return
    }
    setDownloadingAttachmentId(attachment._id)
    try {
      await downloadTaskAttachment(id, attachment._id, attachment.originalName)
    } catch (error) {
      onError(error)
    } finally {
      setDownloadingAttachmentId(null)
    }
  }

  const handleDeleteAttachment = (attachment: TaskAttachment) => {
    if (
      deletedRef.current ||
      deleteAttachmentMutation.isPending ||
      deleteAttachmentInFlightRef.current ||
      removeMutation.isPending
    ) {
      return
    }
    setPendingDeleteAttachment(attachment)
  }

  const handleConfirmDeleteAttachment = () => {
    if (
      !pendingDeleteAttachment ||
      deletedRef.current ||
      deleteAttachmentMutation.isPending ||
      deleteAttachmentInFlightRef.current ||
      removeMutation.isPending
    ) {
      return
    }
    deleteAttachmentInFlightRef.current = true
    setDeletingAttachmentId(pendingDeleteAttachment._id)
    deleteAttachmentMutation.mutate(pendingDeleteAttachment._id)
  }

  const removeMutation = useMutation({
    mutationFn: () => deleteTask(id),
    onError: (error) => {
      setConfirming(false)
      onError(error)
    },
    onSuccess: async () => {
      deletedRef.current = true
      setDeleted(true)
      setConfirming(false)
      await Promise.all([
        client.cancelQueries({ queryKey: taskDetailKey(id) }),
        client.cancelQueries({ queryKey: taskCommentsKey(id) }),
        client.cancelQueries({ queryKey: taskHistoryKey(id) }),
      ])
      client.removeQueries({ queryKey: taskDetailKey(id) })
      client.removeQueries({ queryKey: taskCommentsKey(id) })
      client.removeQueries({ queryKey: taskHistoryKey(id) })
      void client.invalidateQueries({ queryKey: taskListKey })
      void client.invalidateQueries({ queryKey: dashboardKey })
      toast.success('Task deleted.')
      navigate('/tasks', { replace: true })
    },
    onSettled: () => {
      deleteTaskInFlightRef.current = false
    },
  })

  const handleConfirmDeleteTask = () => {
    if (removeMutation.isPending || deleteTaskInFlightRef.current) {
      return
    }
    deleteTaskInFlightRef.current = true
    removeMutation.mutate()
  }

  const currentUserId = user?._id
  const ownerId = project?.owner._id
  const isOwner = Boolean(currentUserId && project && project.owner._id === currentUserId)
  const isCreator = Boolean(currentUserId && task && task.createdBy._id === currentUserId)
  const isCurrentAssignee = Boolean(
    currentUserId && task?.assignee && task.assignee._id === currentUserId,
  )

  const permissionsReady = Boolean(project)
  const canEditAll = permissionsReady && (isOwner || isCreator)
  const canDelete = permissionsReady && isOwner
  const canUpdateStatus = permissionsReady && (canEditAll || isCurrentAssignee)
  const canUploadAttachments = canUpdateStatus
  const canDeleteAttachment = (attachment: TaskAttachment) =>
    canUploadAttachments ||
    Boolean(permissionsReady && currentUserId && attachment.uploadedBy?._id === currentUserId)

  const overdue = task ? isTaskOverdue(task) : false
  const activeStatus: TaskStatus =
    statusMutation.isPending && statusMutation.variables
      ? statusMutation.variables
      : (task?.status ?? 'pending')
  const activeStatusMeta = TASK_STATUS_META[activeStatus]

  const handleStatusChange = (nextStatus: TaskStatus) => {
    if (
      !task ||
      !canUpdateStatus ||
      deletedRef.current ||
      statusUpdateInFlightRef.current ||
      statusMutation.isPending ||
      removeMutation.isPending ||
      nextStatus === task.status
    ) {
      return
    }
    statusUpdateInFlightRef.current = true
    statusMutation.mutate(nextStatus)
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

  const trimmedComment = commentDraft.trim()
  const commentError =
    commentValidationError ??
    (createCommentMutation.isError ? apiError(createCommentMutation.error) : null)

  const handleCommentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (
      deletedRef.current ||
      commentSubmittingRef.current ||
      createCommentMutation.isPending ||
      removeMutation.isPending
    ) {
      return
    }
    if (!trimmedComment) {
      setCommentValidationError('Comment cannot be empty.')
      return
    }
    setCommentValidationError(null)
    commentSubmittingRef.current = true
    createCommentMutation.mutate(trimmedComment)
  }

  if (deleted) {
    return null
  }

  const overviewCellBase = 'min-w-0 px-4 py-3.5 sm:px-5 sm:py-4'
  const desktopOverviewDivider =
    "relative md:before:absolute md:before:inset-y-3.5 md:before:left-0 md:before:w-px md:before:bg-slate-200/75 md:before:content-['']"

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5">
      {taskQuery.isPending ? (
        <TaskDetailSkeleton />
      ) : taskQuery.isError && !task ? (
        <>
          <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px]">
            <Link
              to="/tasks"
              className="shrink-0 cursor-pointer font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Tasks
            </Link>
            <ChevronRight
              aria-hidden="true"
              strokeWidth={1.75}
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
            />
            <span aria-current="page" className="font-medium text-slate-800">
              Task unavailable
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
                  <h1 className="text-base font-semibold text-slate-900">Task unavailable</h1>
                  <p className="break-words text-sm text-red-700">{apiError(taskQuery.error)}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  to="/tasks"
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Back to tasks
                </Link>
                <button
                  type="button"
                  disabled={taskQuery.isFetching}
                  onClick={() => void taskQuery.refetch()}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-800 px-3.5 text-sm font-medium text-white transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50"
                >
                  {taskQuery.isFetching ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            </div>
          </section>
        </>
      ) : task ? (
        <>
          {taskQuery.isError && (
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
                <span>Could not refresh task: {apiError(taskQuery.error)}</span>
              </span>
              <button
                type="button"
                disabled={taskQuery.isFetching}
                onClick={() => void taskQuery.refetch()}
                className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                {taskQuery.isFetching ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}

          {/* Unenclosed Page Header */}
          <header className="space-y-2.5">
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px]"
            >
              {task.project ? (
                <>
                  <Link
                    to="/projects"
                    className="shrink-0 cursor-pointer font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    Projects
                  </Link>
                  <ChevronRight
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  />
                  <Link
                    to={`/projects/${task.project._id}`}
                    title={task.project.name}
                    className="max-w-[200px] cursor-pointer truncate font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:max-w-[280px]"
                  >
                    {task.project.name}
                  </Link>
                  <ChevronRight
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  />
                </>
              ) : (
                <>
                  <Link
                    to="/tasks"
                    className="shrink-0 cursor-pointer font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    Tasks
                  </Link>
                  <ChevronRight
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  />
                </>
              )}
              <span
                aria-current="page"
                title={task.title}
                className="min-w-0 max-w-full truncate font-medium text-slate-800 sm:max-w-[360px] lg:max-w-[480px]"
              >
                {task.title}
              </span>
            </nav>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700"
                >
                  <ListTodo className="h-5 w-5" strokeWidth={1.75} />
                </span>

                <h1 className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] pt-0.5 text-xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[22px]">
                  {task.title}
                </h1>
              </div>

              {(canEditAll || canDelete) && (
                <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:pt-0.5">
                  {canEditAll && (
                    <button
                      ref={editTaskButtonRef}
                      type="button"
                      disabled={removeMutation.isPending}
                      onClick={openEditTaskModal}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
                    >
                      <Pencil
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="h-3.5 w-3.5 shrink-0 text-slate-500"
                      />
                      <span>Edit task</span>
                    </button>
                  )}

                  {canDelete && (
                    <div ref={actionsMenuContainerRef} className="relative shrink-0">
                      <button
                        ref={actionsButtonRef}
                        type="button"
                        aria-label="Task actions"
                        aria-haspopup="menu"
                        aria-expanded={actionsMenuOpen}
                        aria-controls={actionsMenuOpen ? actionsMenuId : undefined}
                        disabled={removeMutation.isPending}
                        onClick={() => setActionsMenuOpen((open) => !open)}
                        onKeyDown={handleActionsTriggerKeyDown}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 ${
                          actionsMenuOpen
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
                          aria-label="Task actions"
                          onKeyDown={handleActionsMenuKeyDown}
                          className="absolute right-0 top-full z-20 mt-1.5 min-w-[164px] max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
                        >
                          <button
                            ref={deleteMenuItemRef}
                            type="button"
                            role="menuitem"
                            disabled={
                              editMutation.isPending ||
                              statusMutation.isPending ||
                              removeMutation.isPending ||
                              createCommentMutation.isPending ||
                              uploadAttachmentMutation.isPending ||
                              deleteAttachmentMutation.isPending
                            }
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
                            <span>Delete task</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {Boolean(projectId) && projectQuery.isPending && (
            <p role="status" className="sr-only">
              Loading project permissions…
            </p>
          )}

          {Boolean(projectId) && projectQuery.isError && (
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
                <span>Could not load project permissions: {apiError(projectQuery.error)}</span>
              </span>
              <button
                type="button"
                disabled={projectQuery.isFetching}
                onClick={() => void projectQuery.refetch()}
                className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                {projectQuery.isFetching ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}

          {/* Task Overview Strip */}
          <section
            aria-label="Task overview"
            className="rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4">
              {/* Status */}
              <div
                className={`${overviewCellBase} border-b border-slate-100 min-[360px]:border-r md:border-b-0 md:border-r-0`}
              >
                <dt className="truncate text-xs font-medium text-slate-500">Status</dt>
                <dd className="mt-2 flex min-h-8 items-center sm:min-h-7">
                  {canUpdateStatus ? (
                    <div className="relative inline-flex max-w-full items-center">
                      <label htmlFor={statusSelectId} className="sr-only">
                        Update task status
                      </label>
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full ${activeStatusMeta.dotClass}`}
                      />
                      <select
                        id={statusSelectId}
                        value={activeStatus}
                        disabled={
                          statusMutation.isPending ||
                          editMutation.isPending ||
                          removeMutation.isPending
                        }
                        aria-busy={statusMutation.isPending}
                        onChange={(event) => handleStatusChange(event.target.value as TaskStatus)}
                        className={`h-8 max-w-full cursor-pointer appearance-none rounded-full border py-0 pl-6 pr-7 text-xs font-medium leading-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/25 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 sm:h-7 ${activeStatusMeta.badgeClass} ${activeStatusMeta.interactiveClass}`}
                      >
                        {TASK_STATUS_OPTIONS.map(([value, label]) => (
                          <option key={value} value={value} className="bg-white text-slate-900">
                            {label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={`pointer-events-none absolute right-2 h-3.5 w-3.5 ${activeStatusMeta.iconClass}`}
                      />
                      {statusMutation.isPending && (
                        <span role="status" className="sr-only">
                          Updating task status…
                        </span>
                      )}
                    </div>
                  ) : (
                    <StatusPill status={task.status} />
                  )}
                </dd>
              </div>

              {/* Priority */}
              <div
                className={`${overviewCellBase} border-b border-slate-100 md:border-b-0 ${desktopOverviewDivider}`}
              >
                <dt className="truncate text-xs font-medium text-slate-500">Priority</dt>
                <dd className="mt-2 flex min-h-8 items-center sm:min-h-7">
                  <PriorityIndicator priority={task.priority} />
                </dd>
              </div>

              {/* Assignee */}
              <div
                className={`${overviewCellBase} border-b border-slate-100 min-[360px]:border-b-0 min-[360px]:border-r md:border-r-0 ${desktopOverviewDivider}`}
              >
                <dt className="truncate text-xs font-medium text-slate-500">Assignee</dt>
                <dd className="mt-2 flex min-h-8 min-w-0 items-center sm:min-h-7">
                  {task.assignee ? (
                    <div className="flex min-w-0 items-center gap-2">
                      <UserAvatar
                        user={task.assignee}
                        accentTeal={Boolean(ownerId && task.assignee._id === ownerId)}
                        size="md"
                      />
                      <span
                        title={`${task.assignee.name} (${task.assignee.email})`}
                        className="truncate text-sm font-medium text-slate-800"
                      >
                        {task.assignee.name}
                      </span>
                    </div>
                  ) : (
                    <div className="flex min-w-0 items-center gap-2">
                      <UserAvatar user={null} size="md" />
                      <span className="truncate text-sm text-slate-400">Unassigned</span>
                    </div>
                  )}
                </dd>
              </div>

              {/* Due date */}
              <div className={`${overviewCellBase} ${desktopOverviewDivider}`}>
                <dt className="truncate text-xs font-medium text-slate-500">Due date</dt>
                <dd className="mt-2 flex min-h-8 min-w-0 items-center sm:min-h-7">
                  {task.dueDate ? (
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`inline-flex min-w-0 items-center gap-1.5 text-sm tabular-nums ${
                          overdue ? 'font-medium text-red-700' : 'font-medium text-slate-800'
                        }`}
                      >
                        <Calendar
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className={`h-4 w-4 shrink-0 ${
                            overdue ? 'text-red-500' : 'text-slate-400'
                          }`}
                        />
                        <time dateTime={task.dueDate} className="truncate">
                          {formatTaskDueDate(task.dueDate)}
                        </time>
                      </span>
                      {overdue && (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-red-200/80 bg-red-50 px-2 py-0.5 text-[11px] font-medium leading-none text-red-700">
                          Overdue
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-slate-400">
                      <Calendar
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="h-4 w-4 shrink-0 text-slate-300"
                      />
                      <span className="truncate">No due date</span>
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Main Two-Column Content (~67:33) */}
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_276px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {/* Left Column: Description & Comments */}
            <div className="min-w-0 space-y-5">
              {/* Description Card */}
              <section
                aria-label="Description"
                className="min-w-0 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6"
              >
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Description
                </h2>
                {task.description ? (
                  <p className="mt-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-slate-700">
                    {task.description}
                  </p>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    No description provided.
                  </p>
                )}
              </section>

              {/* Attachments Card */}
              <TaskAttachmentsCard
                attachments={task.attachments ?? []}
                canUpload={canUploadAttachments}
                canDeleteAttachment={canDeleteAttachment}
                uploading={uploadAttachmentMutation.isPending}
                uploadError={attachmentUploadError}
                downloadingId={downloadingAttachmentId}
                deletingId={deletingAttachmentId}
                disabled={removeMutation.isPending}
                onSelectFile={handleUploadAttachment}
                onDownload={(attachment) => void handleDownloadAttachment(attachment)}
                onDelete={handleDeleteAttachment}
              />

              {/* Comments Card */}
              <section
                aria-label="Comments"
                className="min-w-0 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6"
              >
                <h2 className="flex items-baseline gap-1.5 text-base font-semibold tracking-tight text-slate-900">
                  <span>Comments</span>
                  {comments && (
                    <span className="text-sm font-normal tabular-nums text-slate-500">
                      ({comments.length})
                    </span>
                  )}
                </h2>

                <div className="mt-4">
                  {commentsQuery.isPending ? (
                    <div aria-busy="true" className="space-y-3.5 motion-safe:animate-pulse">
                      <p role="status" className="sr-only">
                        Loading comments…
                      </p>
                      {Array.from({ length: 2 }, (_, index) => (
                        <div key={index} className="flex items-start gap-3">
                          <div className="h-8 w-8 shrink-0 rounded-full bg-slate-100" />
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <div className="h-3.5 w-24 rounded bg-slate-100" />
                              <div className="h-3 w-28 rounded bg-slate-100" />
                            </div>
                            <div className="h-4 w-3/4 rounded bg-slate-100" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : commentsQuery.isError && !comments ? (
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
                            <h3 className="text-sm font-medium text-slate-900">
                              Could not load comments
                            </h3>
                            <p className="break-words text-sm text-red-700">
                              {apiError(commentsQuery.error)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={commentsQuery.isFetching}
                          onClick={() => void commentsQuery.refetch()}
                          className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50"
                        >
                          {commentsQuery.isFetching ? 'Retrying…' : 'Retry'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {commentsQuery.isError && comments && (
                        <div
                          role="alert"
                          className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-red-200 bg-red-50/75 px-3.5 py-2 text-xs text-red-800"
                        >
                          <span className="flex min-w-0 items-center gap-2 break-words">
                            <AlertCircle
                              aria-hidden="true"
                              strokeWidth={1.75}
                              className="h-3.5 w-3.5 shrink-0 text-red-600"
                            />
                            <span>Could not refresh comments: {apiError(commentsQuery.error)}</span>
                          </span>
                          <button
                            type="button"
                            disabled={commentsQuery.isFetching}
                            onClick={() => void commentsQuery.refetch()}
                            className="shrink-0 rounded border border-red-200 bg-white px-2 py-0.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
                          >
                            {commentsQuery.isFetching ? 'Retrying…' : 'Retry'}
                          </button>
                        </div>
                      )}

                      {comments && comments.length > 0 ? (
                        <ul className="divide-y divide-slate-100">
                          {comments.map((comment) => (
                            <li
                              key={comment._id}
                              className="border-slate-100 py-3.5 first:pt-0 last:pb-0"
                            >
                              <div className="flex items-start gap-3">
                                <UserAvatar
                                  user={comment.author}
                                  accentTeal={Boolean(
                                    ownerId && comment.author && comment.author._id === ownerId,
                                  )}
                                  size="lg"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                                    <span className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900">
                                      {comment.author?.name ?? 'Unknown user'}
                                    </span>
                                    <time
                                      dateTime={comment.createdAt}
                                      className="shrink-0 text-xs leading-snug tabular-nums text-slate-500"
                                    >
                                      {formatCommentTimestamp(comment.createdAt)}
                                    </time>
                                  </div>
                                  <p className="mt-1.5 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-slate-700">
                                    {comment.content}
                                  </p>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-400">No comments yet.</p>
                      )}
                    </>
                  )}
                </div>

                <form
                  noValidate
                  onSubmit={handleCommentSubmit}
                  className="mt-5 space-y-3 border-t border-slate-100 pt-4"
                >
                  <div>
                    <label
                      htmlFor={commentInputId}
                      className="mb-1.5 block text-[13px] font-medium text-slate-700"
                    >
                      Add a comment
                    </label>
                    <textarea
                      id={commentInputId}
                      rows={3}
                      placeholder="Write a comment…"
                      disabled={createCommentMutation.isPending || removeMutation.isPending}
                      value={commentDraft}
                      aria-invalid={Boolean(commentError)}
                      aria-describedby={commentError ? `${commentInputId}-error` : undefined}
                      onChange={(event) => {
                        setCommentDraft(event.target.value)
                        if (commentValidationError) {
                          setCommentValidationError(null)
                        }
                        if (createCommentMutation.isError) {
                          createCommentMutation.reset()
                        }
                      }}
                      className={`block min-h-[84px] w-full resize-y rounded-lg border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                        commentError
                          ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                          : 'border-slate-200 hover:border-slate-300 focus:border-teal-700 focus:ring-teal-700/15'
                      }`}
                    />
                    {commentError && (
                      <p
                        id={`${commentInputId}-error`}
                        role="alert"
                        className="mt-1.5 break-words text-xs text-red-600"
                      >
                        {commentError}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      aria-busy={createCommentMutation.isPending}
                      disabled={
                        createCommentMutation.isPending ||
                        removeMutation.isPending ||
                        !trimmedComment
                      }
                      className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:bg-teal-800/45 disabled:text-white/90 disabled:shadow-none sm:h-9 sm:w-auto"
                    >
                      {createCommentMutation.isPending ? 'Posting…' : 'Post comment'}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Right Column: Task Information & Status History */}
            <aside className="min-w-0 space-y-5">
              {/* Task Information Card */}
              <section
                aria-label="Task information"
                className="min-w-0 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Task information
                </h2>

                <dl className="mt-4 space-y-4">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Project</dt>
                    <dd className="mt-1.5">
                      {task.project ? (
                        <Link
                          to={`/projects/${task.project._id}`}
                          title={task.project.name}
                          className="group/proj inline-flex max-w-full cursor-pointer items-center gap-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                          <Folder
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className="h-4 w-4 shrink-0 text-teal-700 transition-colors group-hover/proj:text-teal-800"
                          />
                          <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-teal-700 transition-colors group-hover/proj:text-teal-800">
                            {task.project.name}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-sm text-slate-400">Unavailable</span>
                      )}
                    </dd>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <dt className="text-xs font-medium text-slate-500">Created by</dt>
                    <dd className="mt-2.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          user={task.createdBy}
                          accentTeal={Boolean(ownerId && task.createdBy._id === ownerId)}
                          size="xl"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            title={task.createdBy.name}
                            className="break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900"
                          >
                            {task.createdBy.name}
                          </p>
                          <p
                            title={task.createdBy.email}
                            className="break-words [overflow-wrap:anywhere] text-xs leading-snug text-slate-500"
                          >
                            {task.createdBy.email}
                          </p>
                        </div>
                      </div>
                    </dd>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <dt className="text-xs font-medium text-slate-500">Assignee</dt>
                    <dd className="mt-2.5">
                      {task.assignee ? (
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            user={task.assignee}
                            accentTeal={Boolean(ownerId && task.assignee._id === ownerId)}
                            size="xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              title={task.assignee.name}
                              className="break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900"
                            >
                              {task.assignee.name}
                            </p>
                            <p
                              title={task.assignee.email}
                              className="break-words [overflow-wrap:anywhere] text-xs leading-snug text-slate-500"
                            >
                              {task.assignee.email}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <UserAvatar user={null} size="xl" />
                          <span className="text-sm text-slate-400">Unassigned</span>
                        </div>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Status History Card */}
              <section
                aria-label="Status history"
                className="min-w-0 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Status history
                  </h2>
                  {history && history.length > 0 && (
                    <span className="text-xs font-medium tabular-nums text-slate-500">
                      {history.length} {history.length === 1 ? 'change' : 'changes'}
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  {historyQuery.isPending ? (
                    <div aria-busy="true" className="space-y-3 motion-safe:animate-pulse">
                      <p role="status" className="sr-only">
                        Loading status history…
                      </p>
                      {Array.from({ length: 2 }, (_, index) => (
                        <div key={index} className="space-y-2 pl-5">
                          <div className="flex items-center gap-2">
                            <div className="h-5 w-16 rounded-full bg-slate-100" />
                            <div className="h-5 w-16 rounded-full bg-slate-100" />
                          </div>
                          <div className="h-3.5 w-32 rounded bg-slate-100" />
                          <div className="h-3 w-24 rounded bg-slate-100" />
                        </div>
                      ))}
                    </div>
                  ) : historyQuery.isError && !history ? (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50/40 p-3.5"
                    >
                      <div className="flex flex-col items-start gap-2.5">
                        <div className="flex min-w-0 items-start gap-2">
                          <AlertCircle
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <h3 className="text-sm font-medium text-slate-900">
                              Could not load status history
                            </h3>
                            <p className="break-words text-xs text-red-700">
                              {apiError(historyQuery.error)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={historyQuery.isFetching}
                          onClick={() => void historyQuery.refetch()}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50"
                        >
                          {historyQuery.isFetching ? 'Retrying…' : 'Retry'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {historyQuery.isError && history && (
                        <div
                          role="alert"
                          className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50/75 px-3 py-2 text-xs text-red-800"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 break-words">
                            <AlertCircle
                              aria-hidden="true"
                              strokeWidth={1.75}
                              className="h-3.5 w-3.5 shrink-0 text-red-600"
                            />
                            <span>
                              Could not refresh history: {apiError(historyQuery.error)}
                            </span>
                          </span>
                          <button
                            type="button"
                            disabled={historyQuery.isFetching}
                            onClick={() => void historyQuery.refetch()}
                            className="shrink-0 rounded border border-red-200 bg-white px-2 py-0.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
                          >
                            {historyQuery.isFetching ? 'Retrying…' : 'Retry'}
                          </button>
                        </div>
                      )}

                      {history && history.length > 0 ? (
                        <ol>
                          {history.map((entry, index) => {
                            const toMeta = TASK_STATUS_META[entry.toStatus]
                            const isLast = index === history.length - 1
                            return (
                              <li
                                key={entry._id}
                                className={`relative pl-5 ${isLast ? 'pb-0' : 'pb-4'}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`absolute left-0 top-[7px] h-2 w-2 rounded-full ${toMeta.dotClass}`}
                                />
                                {!isLast && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -bottom-1 left-[3.5px] top-[18px] w-px bg-slate-200/90"
                                  />
                                )}

                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <StatusPill status={entry.fromStatus} compact />
                                    <ArrowRight
                                      aria-hidden="true"
                                      strokeWidth={1.75}
                                      className="h-3 w-3 shrink-0 text-slate-400"
                                    />
                                    <span className="sr-only">to</span>
                                    <StatusPill status={entry.toStatus} compact />
                                  </div>
                                  <p className="mt-1.5 break-words [overflow-wrap:anywhere] text-xs leading-snug text-slate-600">
                                    Changed by{' '}
                                    <span className="font-medium text-slate-900">
                                      {entry.changedBy?.name ?? 'Unknown user'}
                                    </span>
                                  </p>
                                  <time
                                    dateTime={entry.createdAt}
                                    className="mt-0.5 block text-xs leading-snug tabular-nums text-slate-400"
                                  >
                                    {formatCommentTimestamp(entry.createdAt)}
                                  </time>
                                </div>
                              </li>
                            )
                          })}
                        </ol>
                      ) : (
                        <p className="text-sm text-slate-400">No status changes yet.</p>
                      )}
                    </>
                  )}
                </div>
              </section>
            </aside>
          </div>

          {canEditAll && editing && project && (
            <EditTaskModal
              task={task}
              project={project}
              pending={editMutation.isPending}
              serverError={editMutation.error}
              assigneesLoading={projectQuery.isPending}
              assigneesError={projectQuery.isError ? apiError(projectQuery.error) : null}
              onRetryAssignees={() => void projectQuery.refetch()}
              fallbackFocusRef={editTaskButtonRef}
              onSubmit={handleEditTask}
              onClose={closeEditTaskModal}
            />
          )}

          {canDelete && confirming && (
            <DeleteConfirmation
              name={task.title}
              title="Delete task?"
              confirmLabel="Delete task"
              pending={removeMutation.isPending}
              onCancel={() => {
                setConfirming(false)
                window.requestAnimationFrame(() => {
                  actionsButtonRef.current?.focus({ preventScroll: true })
                })
              }}
              onConfirm={handleConfirmDeleteTask}
            />
          )}

          {pendingDeleteAttachment && canDeleteAttachment(pendingDeleteAttachment) && (
            <DeleteConfirmation
              name={pendingDeleteAttachment.originalName}
              title="Delete attachment?"
              confirmLabel="Delete attachment"
              pending={deleteAttachmentMutation.isPending}
              onCancel={() => {
                if (deleteAttachmentMutation.isPending || deleteAttachmentInFlightRef.current) {
                  return
                }
                setPendingDeleteAttachment(null)
              }}
              onConfirm={handleConfirmDeleteAttachment}
            />
          )}
        </>
      ) : null}
    </div>
  )
}
