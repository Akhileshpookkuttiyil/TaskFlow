import { useEffect, useId, useState } from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { DeleteConfirmation } from '../components/DeleteConfirmation'
import { Pagination } from '../components/Pagination'
import { ProjectForm } from '../components/ProjectForm'
import { TaskForm } from '../components/TaskForm'
import { TaskListItem } from '../components/TaskListItem'
import { useToast } from '../components/Toast'
import { apiError } from '../lib/api'
import { addMember, deleteProject, detailKey, getProject, listKey, statuses, updateProject, type ProjectFields } from '../lib/projects'
import { createTask, listTasks, taskDetailKey, taskListKey } from '../lib/tasks'
import { useAppSelector } from '../store/hooks'

const PROJECT_TASKS_LIMIT = 5

export function ProjectDetailPage() {
  const { id = '' } = useParams()
  return <Detail key={id} id={id} />
}

function Detail({ id }: { id: string }) {
  const user = useAppSelector(state => state.auth.user)
  const compactMode = useAppSelector(state => state.ui.compactMode)
  const [editing, setEditing] = useState(false)
  const [creatingTask, setCreatingTask] = useState(false)
  const [tasksPage, setTasksPage] = useState(1)
  const [confirming, setConfirming] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [email, setEmail] = useState('')
  const memberEmailId = useId()
  const toast = useToast()
  const navigate = useNavigate()
  const client = useQueryClient()
  const query = useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => getProject(id, signal),
    enabled: Boolean(id) && !deleted,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error) && error.response && error.response.status >= 400 && error.response.status < 500) {
        return false
      }
      return failureCount < 1
    },
  })
  const project = query.data
  const tasksQuery = useQuery({
    queryKey: [...taskListKey, { scope: 'project', projectId: id, page: tasksPage, limit: PROJECT_TASKS_LIMIT }],
    queryFn: ({ signal }) => listTasks({ page: tasksPage, limit: PROJECT_TASKS_LIMIT, projectId: id }, signal),
    enabled: Boolean(project) && !deleted,
  })
  const tasksList = tasksQuery.data
  useEffect(() => {
    if (tasksList && tasksPage > 1 && !tasksList.tasks.length) {
      setTasksPage(Math.max(1, Math.ceil(tasksList.total / tasksList.limit)))
    }
  }, [tasksList, tasksPage])
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: listKey }),
    client.invalidateQueries({ queryKey: detailKey(id) }),
  ])
  const onError = (error: unknown) => toast('error', apiError(error))
  const edit = useMutation({
    mutationFn: (fields: ProjectFields) => updateProject(id, fields),
    onError,
    onSuccess: async () => {
      await refresh()
      setEditing(false)
      toast('success', 'Project updated.')
    },
  })
  const add = useMutation({
    mutationFn: (address: string) => addMember(id, address),
    onError,
    onSuccess: async () => {
      await refresh()
      setEmail('')
      toast('success', 'Member has access.')
    },
  })
  const createTaskMutation = useMutation({
    mutationFn: createTask,
    onError,
    onSuccess: (task) => {
      client.setQueryData(taskDetailKey(task._id), task)
      void client.invalidateQueries({ queryKey: taskListKey })
      toast('success', 'Task created.')
      navigate(`/tasks/${task._id}`)
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteProject(id),
    onError: error => {
      setConfirming(false)
      onError(error)
    },
    onSuccess: async () => {
      setDeleted(true)
      setConfirming(false)
      await client.cancelQueries({ queryKey: detailKey(id) })
      client.removeQueries({ queryKey: detailKey(id) })
      void client.invalidateQueries({ queryKey: listKey })
      void client.invalidateQueries({ queryKey: taskListKey })
      toast('success', 'Project deleted.')
      navigate('/projects', { replace: true })
    },
  })
  const isOwner = !!project && user?._id === project.owner._id
  return (
    <div className="project-page">
      <Link to="/projects" className="text-sm font-medium text-teal-800 underline">Back to projects</Link>
      {deleted ? null : query.isPending ? <p role="status">Loading project…</p> : query.isError || !project ? (
        <section className="project-panel space-y-3">
          <h1>Project unavailable</h1>
          <p role="alert">{apiError(query.error)}</p>
          <button type="button" className="project-button" disabled={query.isFetching} onClick={() => void query.refetch()}>
            {query.isFetching ? 'Retrying…' : 'Retry'}
          </button>
        </section>
      ) : (
        <>
          <section className="project-panel space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h1 className="min-w-0 break-words">{project.name}</h1>
              <span className="project-status">{statuses[project.status]}</span>
            </div>
            <p className="whitespace-pre-wrap break-words text-slate-700">{project.description || 'No description provided.'}</p>
            {isOwner && <div className="flex gap-2">
              {!editing && <button type="button" className="project-button" onClick={() => setEditing(true)}>Edit project</button>}
              <button type="button" className="project-danger" disabled={edit.isPending || add.isPending || remove.isPending} onClick={() => setConfirming(true)}>Delete project</button>
            </div>}
          </section>
          {isOwner && editing && <ProjectForm initial={project} pending={edit.isPending} onSave={edit.mutate} onCancel={() => setEditing(false)} />}
          <section className="project-panel space-y-2 break-words">
            <h2>Owner</h2>
            <p>{project.owner.name} · {project.owner.email}</p>
          </section>
          <section className="project-panel space-y-3 break-words">
            <h2>Members</h2>
            {project.members.length ? <ul>{project.members.map(member => (
              <li key={member._id}>{member.name} · {member.email}</li>
            ))}</ul> : <p>No members yet.</p>}
            {isOwner && <form className="flex flex-wrap items-end gap-3" onSubmit={event => {
              event.preventDefault()
              const normalized = email.trim().toLowerCase()
              if (!normalized) return
              add.mutate(normalized)
            }}>
              <div className="flex-1">
                <label htmlFor={memberEmailId}>Member email</label>
                <input id={memberEmailId} className="project-input" type="email" required disabled={add.isPending} value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <button type="submit" className="project-primary" disabled={add.isPending}>{add.isPending ? 'Adding…' : 'Add member'}</button>
            </form>}
          </section>
          {creatingTask && (
            <TaskForm
              mode="create"
              lockedProject={project}
              pending={createTaskMutation.isPending}
              serverError={createTaskMutation.error}
              onSubmit={(payload) => createTaskMutation.mutate(payload)}
              onCancel={() => {
                createTaskMutation.reset()
                setCreatingTask(false)
              }}
            />
          )}
          <section
            className={`project-panel ${compactMode ? 'space-y-2.5' : 'space-y-4'}`}
            aria-label="Associated tasks"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>Associated tasks</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/tasks?projectId=${project._id}`}
                  className="text-sm font-medium text-teal-800 underline hover:text-teal-700"
                >
                  View all
                </Link>
                {!creatingTask && (
                  <button
                    type="button"
                    className="project-primary"
                    onClick={() => {
                      createTaskMutation.reset()
                      setCreatingTask(true)
                    }}
                  >
                    New task
                  </button>
                )}
              </div>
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
            ) : tasksList && (tasksList.total === 0 ? (
              <p className="text-sm text-slate-600">No tasks in this project yet.</p>
            ) : !tasksList.tasks.length ? (
              <p role="status">Loading tasks…</p>
            ) : (
              <>
                <ul className="divide-y divide-slate-100" data-compact={compactMode}>
                  {tasksList.tasks.map((task) => (
                    <TaskListItem
                      key={task._id}
                      task={task}
                      compactMode={compactMode}
                      showProject={false}
                    />
                  ))}
                </ul>
                <Pagination
                  page={tasksList.page}
                  limit={tasksList.limit}
                  total={tasksList.total}
                  itemLabel="task"
                  onChange={setTasksPage}
                />
              </>
            ))}
          </section>
          {isOwner && confirming && (
            <DeleteConfirmation
              name={project.name}
              title="Delete project?"
              confirmLabel="Delete project"
              pending={remove.isPending}
              onCancel={() => setConfirming(false)}
              onConfirm={() => remove.mutate()}
            />
          )}
        </>
      )}
    </div>
  )
}
