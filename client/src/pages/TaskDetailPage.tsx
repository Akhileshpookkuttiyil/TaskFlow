import { useId, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { DeleteConfirmation } from '../components/DeleteConfirmation'
import { TaskForm } from '../components/TaskForm'
import { useToast } from '../components/Toast'
import { apiError } from '../lib/api'
import { detailKey as projectDetailKey, getProject } from '../lib/projects'
import {
  createTaskComment,
  deleteTask,
  formatCommentTimestamp,
  formatTaskDueDate,
  getTask,
  isTaskOverdue,
  listTaskComments,
  listTaskHistory,
  priorityBadgeClass,
  statusBadgeClass,
  taskCommentsKey,
  taskDetailKey,
  taskHistoryKey,
  taskListKey,
  taskPriorities,
  taskStatuses,
  updateTask,
  updateTaskStatus,
  type TaskStatus,
  type UpdateTaskPayload,
} from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

function shouldRetry(failureCount: number, error: unknown): boolean {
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

export function TaskDetailPage() {
  const { id = '' } = useParams()
  return <TaskDetail key={id} id={id} />
}

function TaskDetail({ id }: { id: string }) {
  const user = useAppSelector((state) => state.auth.user)
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus | null>(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentValidationError, setCommentValidationError] = useState<string | null>(null)

  const deletedRef = useRef(false)
  const commentSubmittingRef = useRef(false)

  const statusSelectId = useId()
  const commentInputId = useId()
  const toast = useToast()
  const navigate = useNavigate()
  const client = useQueryClient()

  const taskQuery = useQuery({
    queryKey: taskDetailKey(id),
    queryFn: ({ signal }) => getTask(id, signal),
    enabled: Boolean(id) && !deleted,
    retry: shouldRetry,
  })

  const task = taskQuery.data
  const projectId = task?.project?._id ?? ''

  const projectQuery = useQuery({
    queryKey: projectDetailKey(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
    enabled: Boolean(projectId) && !deleted,
    retry: shouldRetry,
  })

  const project = projectQuery.data

  const commentsQuery = useQuery({
    queryKey: taskCommentsKey(id),
    queryFn: ({ signal }) => listTaskComments(id, signal),
    enabled: Boolean(id && task) && !taskQuery.isError && !deleted,
    retry: shouldRetry,
  })

  const comments = commentsQuery.data

  const historyQuery = useQuery({
    queryKey: taskHistoryKey(id),
    queryFn: ({ signal }) => listTaskHistory(id, signal),
    enabled: Boolean(id && task) && !taskQuery.isError && !deleted,
    retry: shouldRetry,
  })

  const history = historyQuery.data

  const onError = (error: unknown) => toast('error', apiError(error))

  const editMutation = useMutation({
    mutationFn: (payload: UpdateTaskPayload) => updateTask(id, payload),
    onError,
    onSuccess: (updatedTask) => {
      client.setQueryData(taskDetailKey(id), updatedTask)
      void client.invalidateQueries({ queryKey: taskListKey })
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskHistoryKey(id) })
      }
      setEditing(false)
      toast('success', 'Task updated.')
    },
  })

  const statusMutation = useMutation({
    mutationFn: (status: TaskStatus) => updateTaskStatus(id, status),
    onError,
    onSuccess: (updatedTask) => {
      client.setQueryData(taskDetailKey(id), updatedTask)
      void client.invalidateQueries({ queryKey: taskListKey })
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskHistoryKey(id) })
      }
      setSelectedStatus(null)
      toast('success', 'Task status updated.')
    },
  })

  const createCommentMutation = useMutation({
    mutationFn: (content: string) => createTaskComment(id, content),
    onError,
    onSuccess: () => {
      setCommentDraft('')
      setCommentValidationError(null)
      toast('success', 'Comment posted.')
      if (!deletedRef.current) {
        void client.invalidateQueries({ queryKey: taskCommentsKey(id) })
      }
    },
    onSettled: () => {
      commentSubmittingRef.current = false
    },
  })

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
      toast('success', 'Task deleted.')
      navigate('/tasks', { replace: true })
    },
  })

  const currentUserId = user?._id
  const isOwner = Boolean(currentUserId && project && project.owner._id === currentUserId)
  const isCreator = Boolean(currentUserId && task && task.createdBy._id === currentUserId)
  const isCurrentAssignee = Boolean(
    currentUserId && task?.assignee && task.assignee._id === currentUserId,
  )

  const permissionsReady = Boolean(project)
  const canEditAll = permissionsReady && (isOwner || isCreator)
  const canDelete = permissionsReady && isOwner
  const isAssigneeStatusOnly = permissionsReady && !canEditAll && isCurrentAssignee
  const isReadOnly = permissionsReady && !canEditAll && !isCurrentAssignee

  const overdue = task ? isTaskOverdue(task) : false
  const effectiveStatus: TaskStatus = selectedStatus ?? task?.status ?? 'pending'

  const handleStatusSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!task || effectiveStatus === task.status) {
      return
    }
    statusMutation.mutate(effectiveStatus)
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

  return (
    <div className="project-page">
      <Link to="/tasks" className="text-sm font-medium text-teal-800 underline">
        Back to tasks
      </Link>

      {deleted ? null : taskQuery.isPending ? (
        <p role="status">Loading task…</p>
      ) : taskQuery.isError || !task ? (
        <section className="project-panel space-y-3">
          <h1>Task unavailable</h1>
          <p role="alert">{apiError(taskQuery.error)}</p>
          <div className="flex flex-wrap gap-2">
            <Link to="/tasks" className="project-primary inline-block">
              Back to tasks
            </Link>
            <button
              type="button"
              className="project-button"
              disabled={taskQuery.isFetching}
              onClick={() => void taskQuery.refetch()}
            >
              {taskQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      ) : (
        <>
          <section
            className={`project-panel space-y-4 ${overdue ? 'border-red-300' : ''}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <h1 className="break-words">{task.title}</h1>
                {task.project && (
                  <p className="text-sm text-slate-600">
                    Project:{' '}
                    <Link
                      to={`/projects/${task.project._id}`}
                      className="font-medium text-teal-800 underline hover:text-teal-700"
                    >
                      {task.project.name}
                    </Link>
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {overdue && (
                  <span className="rounded-full border border-red-200 bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                    Overdue
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${priorityBadgeClass(task.priority)}`}
                >
                  {taskPriorities[task.priority]} priority
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${statusBadgeClass(task.status)}`}
                >
                  {taskStatuses[task.status]}
                </span>
              </div>
            </div>

            <p className="whitespace-pre-wrap break-words text-slate-700">
              {task.description || 'No description provided.'}
            </p>

            <dl className="grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">Deadline</dt>
                <dd className={`mt-1 ${overdue ? 'font-semibold text-red-700' : 'text-slate-900'}`}>
                  {formatTaskDueDate(task.dueDate)}
                  {overdue ? ' (Overdue)' : ''}
                </dd>
              </div>

              <div>
                <dt className="font-medium text-slate-500">Project</dt>
                <dd className="mt-1 text-slate-900">
                  {task.project ? (
                    <Link
                      to={`/projects/${task.project._id}`}
                      className="font-medium text-teal-800 underline hover:text-teal-700"
                    >
                      {task.project.name}
                    </Link>
                  ) : (
                    'Unavailable'
                  )}
                </dd>
              </div>

              <div>
                <dt className="font-medium text-slate-500">Assignee</dt>
                <dd className="mt-1 break-words text-slate-900">
                  {task.assignee
                    ? `${task.assignee.name} · ${task.assignee.email}`
                    : 'Unassigned'}
                </dd>
              </div>

              <div>
                <dt className="font-medium text-slate-500">Created by</dt>
                <dd className="mt-1 break-words text-slate-900">
                  {task.createdBy.name} · {task.createdBy.email}
                </dd>
              </div>
            </dl>

            <div className="border-t border-slate-100 pt-4">
              {projectQuery.isPending ? (
                <p role="status" className="text-sm text-slate-500">
                  Loading project permissions…
                </p>
              ) : projectQuery.isError ? (
                <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700">
                  <span>Could not load project permissions: {apiError(projectQuery.error)}</span>
                  <button
                    type="button"
                    className="project-button"
                    disabled={projectQuery.isFetching}
                    onClick={() => void projectQuery.refetch()}
                  >
                    {projectQuery.isFetching ? 'Retrying…' : 'Retry'}
                  </button>
                </div>
              ) : canEditAll ? (
                <div className="flex flex-wrap gap-2">
                  {!editing && (
                    <button
                      type="button"
                      className="project-button"
                      disabled={removeMutation.isPending}
                      onClick={() => {
                        editMutation.reset()
                        setEditing(true)
                      }}
                    >
                      Edit task
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      className="project-danger"
                      disabled={
                        editMutation.isPending ||
                        removeMutation.isPending ||
                        createCommentMutation.isPending
                      }
                      onClick={() => setConfirming(true)}
                    >
                      Delete task
                    </button>
                  )}
                </div>
              ) : isAssigneeStatusOnly ? (
                <form
                  className="flex flex-wrap items-end gap-3"
                  onSubmit={handleStatusSubmit}
                >
                  <div className="min-w-[200px] flex-1 sm:max-w-xs">
                    <label htmlFor={statusSelectId}>Update status</label>
                    <select
                      id={statusSelectId}
                      className="project-input"
                      disabled={statusMutation.isPending}
                      value={effectiveStatus}
                      onChange={(event) => setSelectedStatus(event.target.value as TaskStatus)}
                    >
                      {Object.entries(taskStatuses).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="project-primary"
                    disabled={statusMutation.isPending || effectiveStatus === task.status}
                  >
                    {statusMutation.isPending ? 'Updating…' : 'Update status'}
                  </button>
                </form>
              ) : isReadOnly ? (
                <p className="text-sm text-slate-500">
                  You have read-only access to this task.
                </p>
              ) : null}
            </div>
          </section>

          {canEditAll && editing && project && (
            <TaskForm
              mode="edit"
              lockedProject={project}
              initialTask={task}
              pending={editMutation.isPending}
              serverError={editMutation.error}
              onSubmit={(payload) => editMutation.mutate(payload)}
              onCancel={() => {
                editMutation.reset()
                setEditing(false)
              }}
            />
          )}

          <section className="project-panel space-y-4" aria-label="Status history">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>Status history</h2>
              {history && (
                <span className="text-xs font-medium text-slate-500">
                  {history.length} {history.length === 1 ? 'change' : 'changes'}
                </span>
              )}
            </div>

            {historyQuery.isPending ? (
              <p role="status" className="text-sm text-slate-500">
                Loading status history…
              </p>
            ) : historyQuery.isError ? (
              <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700">
                <span>Could not load status history: {apiError(historyQuery.error)}</span>
                <button
                  type="button"
                  className="project-button"
                  disabled={historyQuery.isFetching}
                  onClick={() => void historyQuery.refetch()}
                >
                  {historyQuery.isFetching ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            ) : history && history.length > 0 ? (
              <ol className="divide-y divide-slate-100">
                {history.map((entry) => (
                  <li key={entry._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(entry.fromStatus)}`}
                        >
                          {taskStatuses[entry.fromStatus]}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          →
                        </span>
                        <span className="sr-only">to</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(entry.toStatus)}`}
                        >
                          {taskStatuses[entry.toStatus]}
                        </span>
                      </div>
                      <time dateTime={entry.createdAt} className="text-xs text-slate-500">
                        {formatCommentTimestamp(entry.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      Changed by{' '}
                      <span className="font-medium text-slate-900">
                        {entry.changedBy?.name ?? 'Unknown user'}
                      </span>
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-slate-600">No status changes yet.</p>
            )}
          </section>

          <section className="project-panel space-y-4" aria-label="Comments">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>Comments</h2>
              {comments && (
                <span className="text-xs font-medium text-slate-500">
                  {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
                </span>
              )}
            </div>

            {commentsQuery.isPending ? (
              <p role="status" className="text-sm text-slate-500">
                Loading comments…
              </p>
            ) : commentsQuery.isError ? (
              <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700">
                <span>Could not load comments: {apiError(commentsQuery.error)}</span>
                <button
                  type="button"
                  className="project-button"
                  disabled={commentsQuery.isFetching}
                  onClick={() => void commentsQuery.refetch()}
                >
                  {commentsQuery.isFetching ? 'Retrying…' : 'Retry'}
                </button>
              </div>
            ) : comments && comments.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {comments.map((comment) => (
                  <li key={comment._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {comment.author?.name ?? 'Unknown user'}
                      </span>
                      <time dateTime={comment.createdAt} className="text-xs text-slate-500">
                        {formatCommentTimestamp(comment.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-slate-700">
                      {comment.content}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">No comments yet.</p>
            )}

            <form
              noValidate
              className="space-y-3 border-t border-slate-100 pt-4"
              onSubmit={handleCommentSubmit}
            >
              <div>
                <label htmlFor={commentInputId}>Add a comment</label>
                <textarea
                  id={commentInputId}
                  rows={3}
                  className="project-input"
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
                />
                {commentError && (
                  <p id={`${commentInputId}-error`} className="mt-1 text-sm text-red-700">
                    {commentError}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="project-primary"
                  disabled={
                    createCommentMutation.isPending ||
                    removeMutation.isPending ||
                    !trimmedComment
                  }
                >
                  {createCommentMutation.isPending ? 'Posting…' : 'Post comment'}
                </button>
              </div>
            </form>
          </section>

          {canDelete && confirming && (
            <DeleteConfirmation
              name={task.title}
              title="Delete task?"
              confirmLabel="Delete task"
              pending={removeMutation.isPending}
              onCancel={() => setConfirming(false)}
              onConfirm={() => removeMutation.mutate()}
            />
          )}
        </>
      )}
    </div>
  )
}
