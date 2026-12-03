import { useEffect, useId, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { Pagination } from '../components/Pagination'
import { ProjectForm } from '../components/ProjectForm'
import { useToast } from '../components/Toast'
import { apiError } from '../lib/api'
import { createProject, listKey, listProjects, statuses, type StatusFilter } from '../lib/projects'
import { useAppSelector } from '../store/hooks'

export function ProjectsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('')
  const [creating, setCreating] = useState(false)
  const searchId = useId()
  const statusId = useId()
  const term = search.trim()
  const navigate = useNavigate()
  const toast = useToast()
  const client = useQueryClient()
  const compactMode = useAppSelector((state) => state.ui.compactMode)
  const query = useQuery({
    queryKey: [...listKey, page, term, status],
    queryFn: ({ signal }) => listProjects(page, term, status, signal),
  })
  const list = query.data
  useEffect(() => {
    if (list && page > 1 && !list.projects.length) {
      setPage(Math.max(1, Math.ceil(list.total / list.limit)))
    }
  }, [list, page])
  const create = useMutation({
    mutationFn: createProject,
    onSuccess: id => {
      void client.invalidateQueries({ queryKey: listKey })
      toast('success', 'Project created.')
      navigate(`/projects/${id}`)
    },
    onError: error => toast('error', apiError(error)),
  })
  return (
    <div className="project-page">
      <header className="flex items-center justify-between gap-4">
        <h1>Projects</h1>
        {!creating && <button type="button" className="project-primary" onClick={() => setCreating(true)}>New project</button>}
      </header>
      {creating && <ProjectForm pending={create.isPending} onSave={create.mutate} onCancel={() => setCreating(false)} />}
      <section
        className={`project-panel ${compactMode ? 'space-y-2.5' : 'space-y-4'}`}
        aria-label="Project list"
      >
        <div className={`grid sm:grid-cols-[2fr_1fr] ${compactMode ? 'gap-2.5' : 'gap-4'}`}>
          <div>
            <label htmlFor={searchId}>Search by name</label>
            <input id={searchId} className="project-input" type="search" value={search} onChange={e => {
              setSearch(e.target.value)
              setPage(1)
            }} />
          </div>
          <div>
            <label htmlFor={statusId}>Filter by status</label>
            <select id={statusId} className="project-input" value={status} onChange={e => {
              setStatus(e.target.value as StatusFilter)
              setPage(1)
            }}>
              <option value="">All statuses</option>
              {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>
        {query.isPending ? <p role="status">Loading projects…</p> : query.isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <span>{apiError(query.error)}</span>
            <button type="button" className="project-button" disabled={query.isFetching} onClick={() => void query.refetch()}>
              {query.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        ) : list && (list.total === 0 ? (
          <p>{term || status ? 'No projects match your filters.' : 'No projects yet.'}</p>
        ) : !list.projects.length ? (
          <p role="status">Loading projects…</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100" data-compact={compactMode}>
              {list.projects.map(project => (
                <li key={project._id}>
                  <Link
                    to={`/projects/${project._id}`}
                    className={`flex items-baseline justify-between rounded px-2 hover:bg-teal-50 ${
                      compactMode ? 'gap-2 py-1.5' : 'gap-4 py-3'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`block break-words font-medium text-teal-800 ${
                          compactMode ? 'text-sm leading-tight' : ''
                        }`}
                      >
                        {project.name}
                      </span>
                      {project.description && (
                        <p
                          className={`line-clamp-1 break-words text-slate-600 ${
                            compactMode ? 'text-xs' : 'mt-0.5 text-sm'
                          }`}
                        >
                          {project.description}
                        </p>
                      )}
                    </div>
                    <span className="project-status">{statuses[project.status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={list.page} limit={list.limit} total={list.total} itemLabel="project" onChange={setPage} />
          </>
        ))}
      </section>
    </div>
  )
}
