import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, ChevronDown, Folder, Lock } from 'lucide-react'
import { apiError, apiFieldErrors, shouldRetryApiQuery } from '../lib/api'
import {
  detailKey as projectDetailKey,
  getProject,
  type Project,
  type ProjectDetail,
} from '../lib/projects'
import {
  getEligibleAssignees,
  isValidDateInput,
  OBJECT_ID_REGEX,
  taskPriorities,
  taskStatuses,
  toDateInputValue,
  type CreateTaskPayload,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskPayload,
} from '../lib/tasks'

interface BaseTaskFormProps {
  pending: boolean
  serverError?: unknown
  projectSelectRef?: RefObject<HTMLSelectElement | null>
  titleInputRef?: RefObject<HTMLInputElement | null>
  onCancel: () => void
}

interface CreateFromTasksProps extends BaseTaskFormProps {
  mode: 'create'
  projects: Project[]
  projectsLoading?: boolean
  projectsError?: string | null
  onRetryProjects?: () => void
  defaultProjectId?: string
  lockedProject?: undefined
  initialTask?: undefined
  assigneesLoading?: undefined
  assigneesError?: undefined
  onRetryAssignees?: undefined
  onSubmit: (payload: CreateTaskPayload) => void
}

interface CreateFromProjectProps extends BaseTaskFormProps {
  mode: 'create'
  lockedProject: ProjectDetail
  projects?: undefined
  projectsLoading?: undefined
  projectsError?: undefined
  onRetryProjects?: undefined
  defaultProjectId?: undefined
  initialTask?: undefined
  assigneesLoading?: boolean
  assigneesError?: string | null
  onRetryAssignees?: () => void
  onSubmit: (payload: CreateTaskPayload) => void
}

interface EditTaskProps extends BaseTaskFormProps {
  mode: 'edit'
  lockedProject: ProjectDetail
  initialTask: Task
  projects?: undefined
  projectsLoading?: undefined
  projectsError?: undefined
  onRetryProjects?: undefined
  defaultProjectId?: undefined
  assigneesLoading?: boolean
  assigneesError?: string | null
  onRetryAssignees?: () => void
  onSubmit: (payload: UpdateTaskPayload) => void
}

export type TaskFormProps = CreateFromTasksProps | CreateFromProjectProps | EditTaskProps

interface FormErrors {
  projectId?: string
  title?: string
  description?: string
  priority?: string
  status?: string
  dueDate?: string
  assignee?: string
}

type ErrorField = keyof FormErrors

interface EditTaskSnapshot {
  title: string
  description: string
  priority: TaskPriority
  status: TaskStatus
  dueDate: string
  assignee: string
}

function createEditTaskSnapshot(task: Task): EditTaskSnapshot {
  return {
    title: task.title.trim(),
    description: task.description.trim(),
    priority: task.priority,
    status: task.status,
    dueDate: toDateInputValue(task.dueDate ?? null),
    assignee: task.assignee?._id ?? '',
  }
}

const PRIORITY_OPTIONS = Object.entries(taskPriorities) as Array<[TaskPriority, string]>
const STATUS_OPTIONS = Object.entries(taskStatuses) as Array<[TaskStatus, string]>

function isTaskPriority(value: string): value is TaskPriority {
  return value in taskPriorities
}

function isTaskStatus(value: string): value is TaskStatus {
  return value in taskStatuses
}

export function TaskForm(props: TaskFormProps) {
  const {
    mode,
    lockedProject,
    initialTask,
    pending,
    serverError,
    projectSelectRef,
    titleInputRef,
    onCancel,
  } = props
  const isEdit = mode === 'edit'

  const initialProjectId = lockedProject
    ? lockedProject._id
    : props.defaultProjectId && OBJECT_ID_REGEX.test(props.defaultProjectId)
      ? props.defaultProjectId
      : ''

  const [initialEditSnapshot] = useState<EditTaskSnapshot | null>(() =>
    mode === 'edit' ? createEditTaskSnapshot(initialTask) : null,
  )

  const [projectId, setProjectId] = useState(initialProjectId)
  const [title, setTitle] = useState(initialTask?.title ?? '')
  const [description, setDescription] = useState(initialTask?.description ?? '')
  const [priority, setPriority] = useState<TaskPriority>(
    initialEditSnapshot?.priority ?? initialTask?.priority ?? 'medium',
  )
  const [status, setStatus] = useState<TaskStatus>(
    initialEditSnapshot?.status ?? initialTask?.status ?? 'pending',
  )
  const [dueDate, setDueDate] = useState(
    () => initialEditSnapshot?.dueDate ?? toDateInputValue(initialTask?.dueDate ?? null),
  )
  const [assignee, setAssignee] = useState(
    initialEditSnapshot?.assignee ?? initialTask?.assignee?._id ?? '',
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const [clearedServerFields, setClearedServerFields] = useState<Set<ErrorField>>(() => new Set())
  const [dismissedServerError, setDismissedServerError] = useState(false)

  const dueDateInputRef = useRef<HTMLInputElement>(null)
  const assigneeSelectRef = useRef<HTMLSelectElement>(null)

  const projectFieldId = useId()
  const titleFieldId = useId()
  const descriptionFieldId = useId()
  const priorityFieldId = useId()
  const statusFieldId = useId()
  const dueDateFieldId = useId()
  const assigneeFieldId = useId()

  const selectedProjectId = lockedProject ? lockedProject._id : projectId

  const projectDetailQuery = useQuery({
    queryKey: projectDetailKey(selectedProjectId),
    queryFn: ({ signal }) => getProject(selectedProjectId, signal),
    enabled: !lockedProject && OBJECT_ID_REGEX.test(selectedProjectId),
    retry: shouldRetryApiQuery,
  })

  const activeProject =
    lockedProject ??
    (projectDetailQuery.data && projectDetailQuery.data._id === selectedProjectId
      ? projectDetailQuery.data
      : undefined)

  const eligibleAssignees = useMemo(() => getEligibleAssignees(activeProject), [activeProject])
  const assigneesLoading = lockedProject
    ? Boolean(props.assigneesLoading)
    : Boolean(selectedProjectId) && projectDetailQuery.isPending
  const assigneesErrorMessage = lockedProject
    ? (props.assigneesError ?? null)
    : selectedProjectId && projectDetailQuery.isError
      ? apiError(projectDetailQuery.error)
      : null
  const retryAssignees = lockedProject
    ? props.onRetryAssignees
    : () => void projectDetailQuery.refetch()

  // Clear assignee if it is no longer eligible once the selected project's members are loaded.
  useEffect(() => {
    if (!assignee) {
      return
    }
    if (!selectedProjectId) {
      setAssignee('')
      return
    }
    if (activeProject && activeProject._id === selectedProjectId) {
      const eligibleIds = new Set(eligibleAssignees.map((person) => person._id))
      if (!eligibleIds.has(assignee)) {
        setAssignee('')
      }
    }
  }, [assignee, selectedProjectId, activeProject, eligibleAssignees])

  useEffect(() => {
    setClearedServerFields(new Set())
    setDismissedServerError(false)
  }, [serverError])

  const serverFieldErrors = useMemo(() => apiFieldErrors(serverError), [serverError])

  const getFieldError = (field: ErrorField): string | undefined => {
    if (errors[field]) {
      return errors[field]
    }
    if (!clearedServerFields.has(field) && serverFieldErrors[field]) {
      return serverFieldErrors[field]
    }
    return undefined
  }

  const clearFieldError = (field: ErrorField) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    setClearedServerFields((prev) => {
      if (prev.has(field)) return prev
      const next = new Set(prev)
      next.add(field)
      return next
    })
  }

  const handleProjectChange = (nextProjectId: string) => {
    if (nextProjectId === projectId) {
      return
    }
    setProjectId(nextProjectId)
    setAssignee('')
    clearFieldError('projectId')
    clearFieldError('assignee')
  }

  const projectError = getFieldError('projectId')
  const titleError = getFieldError('title')
  const descriptionError = getFieldError('description')
  const priorityError = getFieldError('priority')
  const statusError = getFieldError('status')
  const dueDateError = getFieldError('dueDate')
  const assigneeError = getFieldError('assignee')

  const hasMappedServerFieldError = Boolean(
    serverFieldErrors.projectId ||
      serverFieldErrors.title ||
      serverFieldErrors.description ||
      serverFieldErrors.priority ||
      serverFieldErrors.status ||
      serverFieldErrors.dueDate ||
      serverFieldErrors.assignee,
  )
  const generalServerError =
    serverError && !dismissedServerError && !hasMappedServerFieldError
      ? apiError(serverError)
      : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) {
      return
    }

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const trimmedDueDate = dueDate.trim()
    const nextErrors: FormErrors = {}

    if (!isEdit && (!selectedProjectId || !OBJECT_ID_REGEX.test(selectedProjectId))) {
      nextErrors.projectId = 'Please select a project.'
    }

    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required.'
    }

    if (!isTaskPriority(priority)) {
      nextErrors.priority = 'Select a valid priority.'
    }

    if (!isTaskStatus(status)) {
      nextErrors.status = 'Select a valid status.'
    }

    if (trimmedDueDate && !isValidDateInput(trimmedDueDate)) {
      nextErrors.dueDate = 'Enter a valid deadline.'
    }

    if (assignee) {
      if (!selectedProjectId) {
        nextErrors.assignee = 'Select a project before assigning a task.'
      } else if (assigneesLoading) {
        nextErrors.assignee = 'Wait for project members to load before assigning a task.'
      } else if (activeProject && !eligibleAssignees.some((person) => person._id === assignee)) {
        nextErrors.assignee = 'Assignee must be the project owner or a project member.'
      } else if (!OBJECT_ID_REGEX.test(assignee)) {
        nextErrors.assignee = 'Invalid assignee.'
      }
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setDismissedServerError(true)
      if (nextErrors.projectId) {
        projectSelectRef?.current?.focus()
      } else if (nextErrors.title) {
        titleInputRef?.current?.focus()
      } else if (nextErrors.dueDate) {
        dueDateInputRef.current?.focus()
      } else if (nextErrors.assignee) {
        assigneeSelectRef.current?.focus()
      }
      return
    }

    if (props.mode === 'create') {
      props.onSubmit({
        projectId: selectedProjectId,
        title: trimmedTitle,
        description: trimmedDescription,
        priority,
        status,
        dueDate: trimmedDueDate || null,
        assignee: assignee || null,
      })
    } else {
      const snapshot = initialEditSnapshot ?? createEditTaskSnapshot(props.initialTask)
      const patch: UpdateTaskPayload = {}

      if (trimmedTitle !== snapshot.title) {
        patch.title = trimmedTitle
      }
      if (trimmedDescription !== snapshot.description) {
        patch.description = trimmedDescription
      }
      if (priority !== snapshot.priority) {
        patch.priority = priority
      }
      if (status !== snapshot.status) {
        patch.status = status
      }
      if (trimmedDueDate !== snapshot.dueDate) {
        patch.dueDate = trimmedDueDate || null
      }
      if (assignee !== snapshot.assignee) {
        patch.assignee = assignee || null
      }

      props.onSubmit(patch)
    }
  }

  const projectsList = lockedProject ? [] : props.projects
  const selectedProjectMissingFromList =
    !lockedProject &&
    Boolean(selectedProjectId) &&
    !projectsList.some((item) => item._id === selectedProjectId)

  const assigneeDisabled = pending || !selectedProjectId || assigneesLoading

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-5 sm:px-6">
        <div>
          <label
            htmlFor={projectFieldId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Project
            {!lockedProject && (
              <>
                {' '}
                <span aria-hidden="true" className="text-red-500">
                  *
                </span>
              </>
            )}
          </label>
          {lockedProject ? (
            <div className="relative">
              <Folder
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id={projectFieldId}
                type="text"
                readOnly
                value={lockedProject.name}
                title={lockedProject.name}
                aria-readonly="true"
                className="block h-10 w-full cursor-default truncate rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-700 focus:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/60"
              />
              <Lock
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              />
            </div>
          ) : (
            <>
              <div className="relative">
                <select
                  ref={projectSelectRef}
                  id={projectFieldId}
                  name="projectId"
                  required
                  disabled={pending || Boolean(props.projectsLoading)}
                  value={projectId}
                  aria-invalid={Boolean(projectError)}
                  aria-describedby={projectError ? `${projectFieldId}-error` : undefined}
                  onChange={(event) => handleProjectChange(event.target.value)}
                  className={`block h-10 w-full appearance-none truncate rounded-lg border bg-white pl-3.5 pr-9 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                    projectId ? 'text-slate-900' : 'text-slate-500'
                  } ${
                    projectError
                      ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
                  }`}
                >
                  <option value="" className="text-slate-500">
                    {props.projectsLoading
                      ? 'Loading projects…'
                      : projectsList.length === 0
                        ? 'No accessible projects'
                        : 'Select a project'}
                  </option>
                  {selectedProjectMissingFromList && (
                    <option value={selectedProjectId} className="text-slate-900">
                      Selected project
                    </option>
                  )}
                  {projectsList.map((project) => (
                    <option key={project._id} value={project._id} className="text-slate-900">
                      {project.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                />
              </div>

              {props.projectsError && (
                <div
                  role="alert"
                  className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-red-600"
                >
                  <span>{props.projectsError}</span>
                  {props.onRetryProjects && (
                    <button
                      type="button"
                      className="cursor-pointer font-medium transition-colors hover:text-red-800"
                      onClick={props.onRetryProjects}
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {!props.projectsLoading && !props.projectsError && projectsList.length === 0 && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Create or join a project before creating a task.
                </p>
              )}
            </>
          )}
          {projectError && (
            <p id={`${projectFieldId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
              {projectError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={titleFieldId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Task title{' '}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </label>
          <input
            ref={titleInputRef}
            id={titleFieldId}
            name="title"
            type="text"
            required
            autoComplete="off"
            placeholder="Enter task title"
            disabled={pending}
            value={title}
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? `${titleFieldId}-error` : undefined}
            onChange={(event) => {
              setTitle(event.target.value)
              clearFieldError('title')
            }}
            className={`block h-10 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              titleError
                ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
            }`}
          />
          {titleError && (
            <p id={`${titleFieldId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
              {titleError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={descriptionFieldId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Description (optional)
          </label>
          <textarea
            id={descriptionFieldId}
            name="description"
            rows={3}
            placeholder="Briefly describe the task"
            disabled={pending}
            value={description}
            aria-invalid={Boolean(descriptionError)}
            aria-describedby={descriptionError ? `${descriptionFieldId}-error` : undefined}
            onChange={(event) => {
              setDescription(event.target.value)
              clearFieldError('description')
            }}
            className={`block min-h-[88px] w-full resize-y rounded-lg border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              descriptionError
                ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
            }`}
          />
          {descriptionError && (
            <p
              id={`${descriptionFieldId}-error`}
              role="alert"
              className="mt-1.5 text-xs text-red-600"
            >
              {descriptionError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor={priorityFieldId}
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Priority
            </label>
            <div className="relative">
              <select
                id={priorityFieldId}
                name="priority"
                disabled={pending}
                value={priority}
                aria-invalid={Boolean(priorityError)}
                aria-describedby={priorityError ? `${priorityFieldId}-error` : undefined}
                onChange={(event) => {
                  const nextPriority = event.target.value
                  if (isTaskPriority(nextPriority)) {
                    setPriority(nextPriority)
                    clearFieldError('priority')
                  }
                }}
                className={`block h-10 w-full appearance-none rounded-lg border bg-white pl-3.5 pr-9 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                  priorityError
                    ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                    : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
                }`}
              >
                {PRIORITY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              />
            </div>
            {priorityError && (
              <p
                id={`${priorityFieldId}-error`}
                role="alert"
                className="mt-1.5 text-xs text-red-600"
              >
                {priorityError}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <label
              htmlFor={statusFieldId}
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Status
            </label>
            <div className="relative">
              <select
                id={statusFieldId}
                name="status"
                disabled={pending}
                value={status}
                aria-invalid={Boolean(statusError)}
                aria-describedby={statusError ? `${statusFieldId}-error` : undefined}
                onChange={(event) => {
                  const nextStatus = event.target.value
                  if (isTaskStatus(nextStatus)) {
                    setStatus(nextStatus)
                    clearFieldError('status')
                  }
                }}
                className={`block h-10 w-full appearance-none rounded-lg border bg-white pl-3.5 pr-9 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                  statusError
                    ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                    : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
                }`}
              >
                {STATUS_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              />
            </div>
            {statusError && (
              <p id={`${statusFieldId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
                {statusError}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor={dueDateFieldId}
                className="block text-sm font-medium text-slate-700"
              >
                Deadline (optional)
              </label>
              {dueDate && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setDueDate('')
                    clearFieldError('dueDate')
                  }}
                  className="rounded text-xs font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              ref={dueDateInputRef}
              id={dueDateFieldId}
              name="dueDate"
              type="date"
              disabled={pending}
              value={dueDate}
              aria-invalid={Boolean(dueDateError)}
              aria-describedby={dueDateError ? `${dueDateFieldId}-error` : undefined}
              onChange={(event) => {
                setDueDate(event.target.value)
                clearFieldError('dueDate')
              }}
              className={`block h-10 w-full rounded-lg border bg-white px-3.5 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                dueDate ? 'text-slate-900' : 'text-slate-500'
              } ${
                dueDateError
                  ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                  : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
              }`}
            />
            {dueDateError && (
              <p
                id={`${dueDateFieldId}-error`}
                role="alert"
                className="mt-1.5 text-xs text-red-600"
              >
                {dueDateError}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <label
              htmlFor={assigneeFieldId}
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Assignee (optional)
            </label>
            <div className="relative">
              <select
                ref={assigneeSelectRef}
                id={assigneeFieldId}
                name="assignee"
                disabled={assigneeDisabled}
                value={assignee}
                aria-invalid={Boolean(assigneeError)}
                aria-describedby={assigneeError ? `${assigneeFieldId}-error` : undefined}
                onChange={(event) => {
                  setAssignee(event.target.value)
                  clearFieldError('assignee')
                }}
                className={`block h-10 w-full appearance-none truncate rounded-lg border pl-3.5 pr-9 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/80 disabled:text-slate-400 ${
                  assigneeDisabled
                    ? 'border-slate-200 bg-slate-100/80 text-slate-400'
                    : assigneeError
                      ? 'border-red-300 bg-white text-slate-900 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-300/90 bg-white text-slate-900 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
                }`}
              >
                <option value="">
                  {!selectedProjectId
                    ? 'Select a project first'
                    : assigneesLoading
                      ? 'Loading project members…'
                      : 'Unassigned'}
                </option>
                {eligibleAssignees.map((person) => (
                  <option key={person._id} value={person._id}>
                    {person.name} ({person.isOwner ? 'Owner' : 'Member'}) · {person.email}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.75}
                className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  assigneeDisabled ? 'text-slate-400' : 'text-slate-500'
                }`}
              />
            </div>

            {assigneesErrorMessage && (
              <div
                role="alert"
                className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-red-600"
              >
                <span>{assigneesErrorMessage}</span>
                {retryAssignees && (
                  <button
                    type="button"
                    className="cursor-pointer font-medium transition-colors hover:text-red-800"
                    onClick={retryAssignees}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {assigneeError && (
              <p
                id={`${assigneeFieldId}-error`}
                role="alert"
                className="mt-1.5 text-xs text-red-600"
              >
                {assigneeError}
              </p>
            )}
          </div>
        </div>

        {generalServerError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle
              aria-hidden="true"
              strokeWidth={1.75}
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            />
            <span className="min-w-0 break-words">{generalServerError}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/80 px-5 py-4 sm:px-6">
        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300/90 bg-white px-4 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (isEdit ? 'Saving...' : 'Creating...') : isEdit ? 'Save changes' : 'Create task'}
        </button>
      </div>
    </form>
  )
}
