import { useEffect, useId, useState } from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import { Pagination } from '../components/Pagination'
import { TaskForm } from '../components/TaskForm'
import { TaskListItem } from '../components/TaskListItem'
import { useToast } from '../components/Toast'
import { apiError } from '../lib/api'
import { allProjectsKey, listAllProjects } from '../lib/projects'
import {
  createTask,
  listTasks,
  taskDetailKey,
  taskListKey,
  taskPriorities,
  taskStatuses,
  type TaskPriorityFilter,
  type TaskStatusFilter,
} from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

const TASKS_PAGE_LIMIT = 10

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const projectId = searchParams.get('projectId')?.trim() ?? ''

  const [page, setPage] = useState(1)
  const [prevProjectId, setPrevProjectId] = useState(projectId)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TaskStatusFilter>('')
  const [priority, setPriority] = useState<TaskPriorityFilter>('')
  const [assignedToMe, setAssignedToMe] = useState(false)
  const [creating, setCreating] = useState(false)

  if (projectId !== prevProjectId) {
    setPrevProjectId(projectId)
    setPage(1)
  }

  const searchId = useId()
  const statusId = useId()
  const priorityId = useId()
  const projectFilterId = useId()
  const assignedToMeId = useId()

  const term = search.trim()
  const navigate = useNavigate()
  const toast = useToast()
  const client = useQueryClient()
  const compactMode = useAppSelector((state) => state.ui.compactMode)

  const projectsQuery = useQuery({
    queryKey: allProjectsKey,
    queryFn: ({ signal }) => listAllProjects(signal),
  })

  const tasksQuery = useQuery({
    queryKey: [
      ...taskListKey,
      {
        page,
        limit: TASKS_PAGE_LIMIT,
        search: term,
        status,
        priority,
        projectId,
        assignedToMe,
      },
    ],
    queryFn: ({ signal }) =>
      listTasks(
        {
          page,
          limit: TASKS_PAGE_LIMIT,
          search: term,
          status,
          priority,
          projectId,
          assignedToMe,
        },
        signal,
      ),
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

  const list = tasksQuery.data

  useEffect(() => {
    if (list && page > 1 && !list.tasks.length) {
      setPage(Math.max(1, Math.ceil(list.total / list.limit)))
    }
  }, [list, page])

  const create = useMutation({
    mutationFn: createTask,
    onSuccess: (task) => {
      client.setQueryData(taskDetailKey(task._id), task)
      void client.invalidateQueries({ queryKey: taskListKey })
      toast('success', 'Task created.')
      navigate(`/tasks/${task._id}`)
    },
    onError: (error) => {
      toast('error', apiError(error))
    },
  })

  const accessibleProjects = projectsQuery.data ?? []
  const projectInList = Boolean(projectId) && accessibleProjects.some((item) => item._id === projectId)
  const hasFilters = Boolean(term || status || priority || projectId || assignedToMe)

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

  const clearFilters = () => {
    setSearch('')
    setStatus('')
    setPriority('')
    setAssignedToMe(false)
    if (projectId) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('projectId')
      setSearchParams(nextParams, { replace: true })
    }
    setPage(1)
  }

  return (
    <div className="project-page">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1>Tasks</h1>
        {!creating && (
          <button
            type="button"
            className="project-primary"
            onClick={() => {
              create.reset()
              setCreating(true)
            }}
          >
            New task
          </button>
        )}
      </header>

      {creating && (
        <TaskForm
          mode="create"
          projects={accessibleProjects}
          projectsLoading={projectsQuery.isPending}
          projectsError={projectsQuery.isError ? apiError(projectsQuery.error) : null}
          onRetryProjects={() => void projectsQuery.refetch()}
          defaultProjectId={projectInList ? projectId : ''}
          pending={create.isPending}
          serverError={create.error}
          onSubmit={(payload) => create.mutate(payload)}
          onCancel={() => {
            create.reset()
            setCreating(false)
          }}
        />
      )}

      <section
        className={`project-panel ${compactMode ? 'space-y-2.5' : 'space-y-4'}`}
        aria-label="Task list"
      >
        <div className={`grid sm:grid-cols-2 lg:grid-cols-4 ${compactMode ? 'gap-2.5' : 'gap-4'}`}>
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor={searchId}>Search by title</label>
            <input
              id={searchId}
              className="project-input"
              type="search"
              placeholder="Search tasks…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>

          <div>
            <label htmlFor={statusId}>Status</label>
            <select
              id={statusId}
              className="project-input"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as TaskStatusFilter)
                setPage(1)
              }}
            >
              <option value="">All statuses</option>
              {Object.entries(taskStatuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={priorityId}>Priority</label>
            <select
              id={priorityId}
              className="project-input"
              value={priority}
              onChange={(event) => {
                setPriority(event.target.value as TaskPriorityFilter)
                setPage(1)
              }}
            >
              <option value="">All priorities</option>
              {Object.entries(taskPriorities).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={projectFilterId}>Project</label>
            <select
              id={projectFilterId}
              className="project-input"
              value={projectId}
              onChange={(event) => updateProjectFilter(event.target.value)}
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
            {projectsQuery.isError && (
              <div role="alert" className="mt-1 flex flex-wrap items-center gap-2 text-xs text-red-700">
                <span>Could not load all projects.</span>
                <button
                  type="button"
                  className="underline hover:text-red-900"
                  onClick={() => void projectsQuery.refetch()}
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <input
              id={assignedToMeId}
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-teal-800 accent-teal-800"
              checked={assignedToMe}
              onChange={(event) => {
                setAssignedToMe(event.target.checked)
                setPage(1)
              }}
            />
            <label htmlFor={assignedToMeId} className="cursor-pointer select-none">
              Assigned to me
            </label>
          </div>

          {hasFilters && (
            <button type="button" className="project-button text-xs" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {tasksQuery.isPending ? (
          <p role="status">Loading tasks…</p>
        ) : tasksQuery.isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <span>{apiError(tasksQuery.error)}</span>
            <button
              type="button"
              className="project-button"
              disabled={tasksQuery.isFetching}
              onClick={() => void tasksQuery.refetch()}
            >
              {tasksQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        ) : (
          list &&
          (list.total === 0 ? (
            <p className="text-sm text-slate-600">
              {hasFilters ? 'No tasks match your filters.' : 'No tasks yet.'}
            </p>
          ) : !list.tasks.length ? (
            <p role="status">Loading tasks…</p>
          ) : (
            <>
              <ul className="divide-y divide-slate-100" data-compact={compactMode}>
                {list.tasks.map((task) => (
                  <TaskListItem key={task._id} task={task} compactMode={compactMode} />
                ))}
              </ul>
              <Pagination
                page={list.page}
                limit={list.limit}
                total={list.total}
                itemLabel="task"
                onChange={setPage}
              />
            </>
          ))
        )}
      </section>
    </div>
  )
}
