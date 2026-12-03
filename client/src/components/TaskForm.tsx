import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { apiError, apiFieldErrors } from '../lib/api'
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

interface BaseProps {
  pending: boolean
  serverError?: unknown
  onCancel: () => void
}

interface CreateFromTasksProps extends BaseProps {
  mode: 'create'
  projects: Project[]
  projectsLoading?: boolean
  projectsError?: string | null
  onRetryProjects?: () => void
  defaultProjectId?: string
  lockedProject?: undefined
  initialTask?: undefined
  onSubmit: (payload: CreateTaskPayload) => void
}

interface CreateFromProjectProps extends BaseProps {
  mode: 'create'
  lockedProject: ProjectDetail
  projects?: undefined
  projectsLoading?: undefined
  projectsError?: undefined
  onRetryProjects?: undefined
  defaultProjectId?: undefined
  initialTask?: undefined
  onSubmit: (payload: CreateTaskPayload) => void
}

interface EditTaskProps extends BaseProps {
  mode: 'edit'
  lockedProject: ProjectDetail
  initialTask: Task
  projects?: undefined
  projectsLoading?: undefined
  projectsError?: undefined
  onRetryProjects?: undefined
  defaultProjectId?: undefined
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

function isTaskPriority(value: string): value is TaskPriority {
  return value in taskPriorities
}

function isTaskStatus(value: string): value is TaskStatus {
  return value in taskStatuses
}

export function TaskForm(props: TaskFormProps) {
  const { mode, lockedProject, initialTask, pending, serverError, onCancel } = props
  const isEdit = mode === 'edit'

  const initialProjectId = lockedProject
    ? lockedProject._id
    : props.defaultProjectId && OBJECT_ID_REGEX.test(props.defaultProjectId)
      ? props.defaultProjectId
      : ''

  const [projectId, setProjectId] = useState(initialProjectId)
  const [title, setTitle] = useState(initialTask?.title ?? '')
  const [description, setDescription] = useState(initialTask?.description ?? '')
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'medium')
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? 'pending')
  const [dueDate, setDueDate] = useState(toDateInputValue(initialTask?.dueDate ?? null))
  const [assignee, setAssignee] = useState(initialTask?.assignee?._id ?? '')
  const [errors, setErrors] = useState<FormErrors>({})
  const [clearedServerFields, setClearedServerFields] = useState<Set<string>>(() => new Set())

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
    retry: (failureCount, error) => {
      if (
        axios.isAxiosError(error) &&
        error.response &&
        error.response.status >= 400 &&
        error.response.status < 500
      ) {
        return false
      }
      return failureCount < 1
    },
  })

  const activeProject =
    lockedProject ??
    (projectDetailQuery.data && projectDetailQuery.data._id === selectedProjectId
      ? projectDetailQuery.data
      : undefined)

  const eligibleAssignees = useMemo(() => getEligibleAssignees(activeProject), [activeProject])
  const assigneesLoading = !lockedProject && Boolean(selectedProjectId) && projectDetailQuery.isPending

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
    setProjectId(nextProjectId)
    clearFieldError('projectId')
    clearFieldError('assignee')

    if (!nextProjectId) {
      setAssignee('')
      return
    }

    if (assignee && !lockedProject) {
      const nextProject = props.projects.find((item) => item._id === nextProjectId)
      if (nextProject && nextProject.owner) {
        const knownParticipantIds = new Set<string>([
          nextProject.owner,
          ...(nextProject.members ?? []),
        ])
        if (!knownParticipantIds.has(assignee)) {
          setAssignee('')
        }
      }
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const trimmedDueDate = dueDate.trim()
    const nextErrors: FormErrors = {}

    if (!isEdit && (!selectedProjectId || !OBJECT_ID_REGEX.test(selectedProjectId))) {
      nextErrors.projectId = 'Please select a project.'
    }

    if (!trimmedTitle) {
      nextErrors.title = 'Title is required.'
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
      props.onSubmit({
        title: trimmedTitle,
        description: trimmedDescription,
        priority,
        status,
        dueDate: trimmedDueDate || null,
        assignee: assignee || null,
      })
    }
  }

  const projectError = getFieldError('projectId')
  const titleError = getFieldError('title')
  const descriptionError = getFieldError('description')
  const priorityError = getFieldError('priority')
  const statusError = getFieldError('status')
  const dueDateError = getFieldError('dueDate')
  const assigneeError = getFieldError('assignee')

  const projectsList = lockedProject ? [] : props.projects
  const selectedProjectMissingFromList =
    !lockedProject &&
    Boolean(selectedProjectId) &&
    !projectsList.some((item) => item._id === selectedProjectId)

  return (
    <form noValidate className="project-panel space-y-4" onSubmit={handleSubmit}>
      <h2>{isEdit ? 'Edit task' : 'Create task'}</h2>

      <div>
        <label htmlFor={projectFieldId}>Project</label>
        {lockedProject ? (
          <select
            id={projectFieldId}
            className="project-input bg-slate-50 text-slate-700"
            value={lockedProject._id}
            disabled
            aria-readonly="true"
          >
            <option value={lockedProject._id}>{lockedProject.name}</option>
          </select>
        ) : (
          <>
            <select
              id={projectFieldId}
              className="project-input"
              disabled={pending || Boolean(props.projectsLoading)}
              value={projectId}
              aria-invalid={Boolean(projectError)}
              aria-describedby={projectError ? `${projectFieldId}-error` : undefined}
              onChange={(event) => handleProjectChange(event.target.value)}
            >
              <option value="">
                {props.projectsLoading
                  ? 'Loading projects…'
                  : projectsList.length === 0
                    ? 'No accessible projects'
                    : 'Select a project'}
              </option>
              {selectedProjectMissingFromList && (
                <option value={selectedProjectId}>Selected project</option>
              )}
              {projectsList.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
            {props.projectsError && (
              <div role="alert" className="mt-1 flex flex-wrap items-center gap-2 text-sm text-red-700">
                <span>{props.projectsError}</span>
                {props.onRetryProjects && (
                  <button
                    type="button"
                    className="underline hover:text-red-900"
                    onClick={props.onRetryProjects}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            {!props.projectsLoading && !props.projectsError && projectsList.length === 0 && (
              <p className="mt-1 text-xs text-slate-500">
                Create or join a project before creating a task.
              </p>
            )}
          </>
        )}
        {projectError && (
          <p id={`${projectFieldId}-error`} className="mt-1 text-sm text-red-700">
            {projectError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={titleFieldId}>Title</label>
        <input
          id={titleFieldId}
          type="text"
          className="project-input"
          disabled={pending}
          value={title}
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? `${titleFieldId}-error` : undefined}
          onChange={(event) => {
            setTitle(event.target.value)
            clearFieldError('title')
          }}
        />
        {titleError && (
          <p id={`${titleFieldId}-error`} className="mt-1 text-sm text-red-700">
            {titleError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={descriptionFieldId}>Description</label>
        <textarea
          id={descriptionFieldId}
          className="project-input"
          rows={3}
          disabled={pending}
          value={description}
          aria-invalid={Boolean(descriptionError)}
          aria-describedby={descriptionError ? `${descriptionFieldId}-error` : undefined}
          onChange={(event) => {
            setDescription(event.target.value)
            clearFieldError('description')
          }}
        />
        {descriptionError && (
          <p id={`${descriptionFieldId}-error`} className="mt-1 text-sm text-red-700">
            {descriptionError}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={priorityFieldId}>Priority</label>
          <select
            id={priorityFieldId}
            className="project-input"
            disabled={pending}
            value={priority}
            aria-invalid={Boolean(priorityError)}
            aria-describedby={priorityError ? `${priorityFieldId}-error` : undefined}
            onChange={(event) => {
              const value = event.target.value
              if (isTaskPriority(value)) {
                setPriority(value)
                clearFieldError('priority')
              }
            }}
          >
            {Object.entries(taskPriorities).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {priorityError && (
            <p id={`${priorityFieldId}-error`} className="mt-1 text-sm text-red-700">
              {priorityError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={statusFieldId}>Status</label>
          <select
            id={statusFieldId}
            className="project-input"
            disabled={pending}
            value={status}
            aria-invalid={Boolean(statusError)}
            aria-describedby={statusError ? `${statusFieldId}-error` : undefined}
            onChange={(event) => {
              const value = event.target.value
              if (isTaskStatus(value)) {
                setStatus(value)
                clearFieldError('status')
              }
            }}
          >
            {Object.entries(taskStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {statusError && (
            <p id={`${statusFieldId}-error`} className="mt-1 text-sm text-red-700">
              {statusError}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={dueDateFieldId}>Deadline</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id={dueDateFieldId}
              type="date"
              className="project-input !mt-0"
              disabled={pending}
              value={dueDate}
              aria-invalid={Boolean(dueDateError)}
              aria-describedby={dueDateError ? `${dueDateFieldId}-error` : undefined}
              onChange={(event) => {
                setDueDate(event.target.value)
                clearFieldError('dueDate')
              }}
            />
            {dueDate && (
              <button
                type="button"
                className="project-button shrink-0"
                disabled={pending}
                onClick={() => {
                  setDueDate('')
                  clearFieldError('dueDate')
                }}
              >
                Clear
              </button>
            )}
          </div>
          {dueDateError && (
            <p id={`${dueDateFieldId}-error`} className="mt-1 text-sm text-red-700">
              {dueDateError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={assigneeFieldId}>Assignee</label>
          <select
            id={assigneeFieldId}
            className="project-input"
            disabled={pending || !selectedProjectId || assigneesLoading}
            value={assignee}
            aria-invalid={Boolean(assigneeError)}
            aria-describedby={assigneeError ? `${assigneeFieldId}-error` : undefined}
            onChange={(event) => {
              setAssignee(event.target.value)
              clearFieldError('assignee')
            }}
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
          {!lockedProject && selectedProjectId && projectDetailQuery.isError && (
            <div role="alert" className="mt-1 flex flex-wrap items-center gap-2 text-xs text-red-700">
              <span>{apiError(projectDetailQuery.error)}</span>
              <button
                type="button"
                className="underline hover:text-red-900"
                onClick={() => void projectDetailQuery.refetch()}
              >
                Retry
              </button>
            </div>
          )}
          {assigneeError && (
            <p id={`${assigneeFieldId}-error`} className="mt-1 text-sm text-red-700">
              {assigneeError}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="project-primary">
          {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
        </button>
        <button type="button" disabled={pending} className="project-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
