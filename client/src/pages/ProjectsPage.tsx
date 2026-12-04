import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Folder,
  PauseCircle,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { CreateProjectModal } from '../components/CreateProjectModal'
import {
  ListingCountBadge,
  ListingEmptyState,
  ListingLoadError,
  ListingPageHeader,
  ListingRefreshError,
  ListingSearchInput,
  ListingStatusTabs,
  ListingSurface,
  type StatusTabOption,
} from '../components/ListingShell'
import { Pagination } from '../components/Pagination'
import { useToast } from '../components/Toast'
import { apiError, shouldRetryApiQuery } from '../lib/api'
import { dashboardKey } from '../lib/dashboard'
import {
  createProject,
  listKey,
  listProjects,
  statuses as projectStatuses,
  type Project,
  type ProjectFields,
  type Status,
  type StatusFilter,
} from '../lib/projects'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import { useAppSelector } from '../store/hooks'

const SKELETON_ROWS = 5

const STATUS_TABS: ReadonlyArray<StatusTabOption<StatusFilter>> = [
  { value: '', label: 'All projects' },
  { value: 'active', label: projectStatuses.active },
  { value: 'on-hold', label: projectStatuses['on-hold'] },
  { value: 'completed', label: projectStatuses.completed },
]

const STATUS_META: Record<
  Status,
  { label: string; badgeClass: string; iconClass: string; icon: LucideIcon }
> = {
  active: {
    label: projectStatuses.active,
    badgeClass: 'border-teal-200/80 bg-teal-50/75 text-teal-700',
    iconClass: 'text-teal-600',
    icon: CircleDot,
  },
  'on-hold': {
    label: projectStatuses['on-hold'],
    badgeClass: 'border-amber-200/80 bg-amber-50/75 text-amber-700',
    iconClass: 'text-amber-600',
    icon: PauseCircle,
  },
  completed: {
    label: projectStatuses.completed,
    badgeClass: 'border-emerald-200/80 bg-emerald-50/75 text-emerald-700',
    iconClass: 'text-emerald-600',
    icon: CheckCircle2,
  },
}

const updatedDateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

function formatProjectUpdatedAt(updatedAt?: string): string {
  if (!updatedAt) {
    return '—'
  }
  const parsed = new Date(updatedAt)
  if (Number.isNaN(parsed.getTime())) {
    return '—'
  }
  return updatedDateFormatter.format(parsed)
}

function getProjectMemberCount(project: Project): number {
  const ownerCount = project.owner ? 1 : 0
  const memberCount = Array.isArray(project.members) ? project.members.length : 0
  return ownerCount + memberCount
}

function getUserProjectRole(project: Project, userId?: string): 'Owner' | 'Member' | null {
  if (!userId) {
    return null
  }
  if (project.owner === userId) {
    return 'Owner'
  }
  if (Array.isArray(project.members) && project.members.includes(userId)) {
    return 'Member'
  }
  return null
}

function ProjectStatusBadge({ status }: { status: Status }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4 ${meta.badgeClass}`}
    >
      <Icon aria-hidden="true" strokeWidth={1.75} className={`h-3.5 w-3.5 shrink-0 ${meta.iconClass}`} />
      <span>{meta.label}</span>
    </span>
  )
}

function ProjectRoleBadge({ role }: { role: 'Owner' | 'Member' | null }) {
  if (!role) {
    return <span className="text-xs text-slate-400">—</span>
  }
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4 ${
        role === 'Owner'
          ? 'border-slate-200/90 bg-slate-100/80 text-slate-700'
          : 'border-slate-200/80 bg-slate-50 text-slate-600'
      }`}
    >
      {role}
    </span>
  )
}

function ProjectTableRow({
  project,
  userId,
  compactMode,
  onOpen,
}: {
  project: Project
  userId?: string
  compactMode: boolean
  onOpen: (projectId: string) => void
}) {
  const memberCount = getProjectMemberCount(project)
  const role = getUserProjectRole(project, userId)
  const formattedUpdatedAt = formatProjectUpdatedAt(project.updatedAt)
  const hasValidUpdatedAt = Boolean(project.updatedAt && formattedUpdatedAt !== '—')
  const cellPy = compactMode ? 'py-2.5' : 'py-3.5'

  const handleRowClick = (event: MouseEvent<HTMLTableRowElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('a, button, input, select, textarea')) {
      return
    }
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) {
      return
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    onOpen(project._id)
  }

  return (
    <tr
      data-project-id={project._id}
      onClick={handleRowClick}
      className="group/row cursor-pointer border-slate-100 transition-[background-color] hover:bg-slate-50/80"
    >
      <td className={`min-w-0 pl-4 pr-3 sm:pl-5 ${cellPy}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`hidden shrink-0 items-center justify-center rounded-md border border-teal-200/75 bg-teal-50 text-teal-700 lg:flex ${
              compactMode ? 'h-6 w-6' : 'h-7 w-7'
            }`}
          >
            <Folder className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <Link
              to={`/projects/${project._id}`}
              title={project.name}
              className="line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900 transition-colors group-hover/row:text-teal-800 hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {project.name}
            </Link>
            {project.description ? (
              <p
                title={project.description}
                className="mt-0.5 line-clamp-1 break-words [overflow-wrap:anywhere] text-xs text-slate-500"
              >
                {project.description}
              </p>
            ) : (
              <p className="mt-0.5 truncate text-xs text-slate-400">No description</p>
            )}
          </div>
        </div>
      </td>

      <td className={`whitespace-nowrap px-2 xl:px-3 ${cellPy}`}>
        <ProjectRoleBadge role={role} />
      </td>

      <td className={`whitespace-nowrap px-2 xl:px-3 ${cellPy}`}>
        <span className="inline-flex items-center gap-1.5 text-[13px] tabular-nums text-slate-600">
          <Users aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            {memberCount} {memberCount === 1 ? 'member' : 'members'}
          </span>
        </span>
      </td>

      <td className={`whitespace-nowrap px-2 xl:px-3 ${cellPy}`}>
        <ProjectStatusBadge status={project.status} />
      </td>

      <td className={`whitespace-nowrap px-2 xl:px-3 ${cellPy}`}>
        <span className="inline-flex items-center gap-1.5 text-[13px] tabular-nums text-slate-600">
          <Calendar
            aria-hidden="true"
            strokeWidth={1.75}
            className="h-3.5 w-3.5 shrink-0 text-slate-400"
          />
          {hasValidUpdatedAt ? (
            <time dateTime={project.updatedAt}>{formattedUpdatedAt}</time>
          ) : (
            <span>{formattedUpdatedAt}</span>
          )}
        </span>
      </td>

      <td className={`pl-1 pr-3 text-right xl:pr-5 ${cellPy}`}>
        <ChevronRight
          aria-hidden="true"
          strokeWidth={1.75}
          className="ml-auto h-4 w-4 text-slate-400 transition-transform duration-150 group-hover/row:translate-x-0.5 group-hover/row:text-teal-700"
        />
      </td>
    </tr>
  )
}

function ProjectMobileCard({
  project,
  userId,
  compactMode,
}: {
  project: Project
  userId?: string
  compactMode: boolean
}) {
  const memberCount = getProjectMemberCount(project)
  const role = getUserProjectRole(project, userId)
  const formattedUpdatedAt = formatProjectUpdatedAt(project.updatedAt)
  const hasValidUpdatedAt = Boolean(project.updatedAt && formattedUpdatedAt !== '—')

  return (
    <li data-project-id={project._id} className="border-slate-100">
      <Link
        to={`/projects/${project._id}`}
        className={`group block transition-[background-color] hover:bg-slate-50/80 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700 ${
          compactMode ? 'p-3' : 'p-3.5'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <span className="line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-medium leading-snug text-slate-900 transition-colors group-hover:text-teal-800">
              {project.name}
            </span>
            {project.description ? (
              <p className="mt-1 line-clamp-1 break-words [overflow-wrap:anywhere] text-xs text-slate-500">
                {project.description}
              </p>
            ) : (
              <p className="mt-1 truncate text-xs text-slate-400">No description</p>
            )}
          </div>
          <ChevronRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700"
          />
        </div>

        <div className={`flex flex-wrap items-center gap-1.5 ${compactMode ? 'mt-2' : 'mt-2.5'}`}>
          <ProjectStatusBadge status={project.status} />
          {role && <ProjectRoleBadge role={role} />}
        </div>

        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 text-xs ${
            compactMode ? 'mt-2.5 pt-2' : 'mt-3 pt-2.5'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 tabular-nums text-slate-600">
            <Users aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {memberCount} {memberCount === 1 ? 'member' : 'members'}
            </span>
          </span>

          <span className="inline-flex shrink-0 items-center gap-1.5 tabular-nums text-slate-500">
            <Calendar
              aria-hidden="true"
              strokeWidth={1.75}
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
            />
            {hasValidUpdatedAt ? (
              <time dateTime={project.updatedAt}>Updated {formattedUpdatedAt}</time>
            ) : (
              <span>Updated {formattedUpdatedAt}</span>
            )}
          </span>
        </div>
      </Link>
    </li>
  )
}

function ProjectsListSkeleton({ compactMode }: { compactMode: boolean }) {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading projects…
      </p>

      {/* Desktop & tablet table skeleton */}
      <div className="hidden overflow-hidden rounded-lg border border-slate-200/80 md:block">
        <div
          className={`grid grid-cols-[minmax(0,1fr)_82px_106px_122px_122px_32px] items-center border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-400 xl:grid-cols-[minmax(0,1fr)_116px_140px_144px_154px_44px] ${
            compactMode ? 'py-2' : 'py-2.5'
          }`}
        >
          <span className="pl-4 pr-3 sm:pl-5">Project name</span>
          <span className="px-2 xl:px-3">Role</span>
          <span className="px-2 xl:px-3">Members</span>
          <span className="px-2 xl:px-3">Status</span>
          <span className="px-2 xl:px-3">Last updated</span>
          <span className="sr-only">Open project</span>
        </div>
        <div className="divide-y divide-slate-100 bg-white">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className={`grid grid-cols-[minmax(0,1fr)_82px_106px_122px_122px_32px] items-center motion-safe:animate-pulse xl:grid-cols-[minmax(0,1fr)_116px_140px_144px_154px_44px] ${
                compactMode ? 'py-2.5' : 'py-3.5'
              }`}
            >
              <div className="flex items-center gap-2.5 pl-4 pr-3 sm:pl-5">
                <div
                  className={`hidden shrink-0 rounded-md bg-slate-100 lg:block ${
                    compactMode ? 'h-6 w-6' : 'h-7 w-7'
                  }`}
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="h-4 w-44 max-w-full rounded bg-slate-100" />
                  <div className="h-3 w-56 max-w-full rounded bg-slate-100" />
                </div>
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-5 w-14 rounded-md bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-3.5 w-20 rounded bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-5 w-20 rounded-full bg-slate-100" />
              </div>
              <div className="px-2 xl:px-3">
                <div className="h-3.5 w-20 rounded bg-slate-100" />
              </div>
              <div className="pl-1 pr-3 xl:pr-5">
                <div className="ml-auto h-4 w-4 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile card skeleton */}
      <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className={`space-y-2.5 motion-safe:animate-pulse ${compactMode ? 'p-3' : 'p-3.5'}`}
          >
            <div className="space-y-1.5">
              <div className="h-4 w-3/4 rounded bg-slate-100" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-20 rounded-full bg-slate-100" />
              <div className="h-5 w-14 rounded-md bg-slate-100" />
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <div className="h-3.5 w-20 rounded bg-slate-100" />
              <div className="h-3.5 w-24 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ProjectsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('')
  const [creating, setCreating] = useState(false)
  const searchId = useId()
  const term = search.trim()
  const debouncedTerm = useDebouncedValue(term, 250)
  const [prevDebouncedTerm, setPrevDebouncedTerm] = useState(debouncedTerm)

  if (debouncedTerm !== prevDebouncedTerm) {
    setPrevDebouncedTerm(debouncedTerm)
    if (page !== 1) {
      setPage(1)
    }
  }

  const hasFilters = Boolean(term || status)
  const navigate = useNavigate()
  const toast = useToast()
  const client = useQueryClient()
  const compactMode = useAppSelector((state) => state.ui.compactMode)
  const currentUser = useAppSelector((state) => state.auth.user)
  const createInFlightRef = useRef(false)
  const newProjectButtonRef = useRef<HTMLButtonElement>(null)

  const query = useQuery({
    queryKey: [...listKey, page, debouncedTerm, status],
    queryFn: ({ signal }) => listProjects(page, debouncedTerm, status, signal),
    placeholderData: keepPreviousData,
    retry: shouldRetryApiQuery,
  })
  const list = query.data

  useEffect(() => {
    if (list && !query.isPlaceholderData) {
      const totalPages = Math.max(1, Math.ceil(list.total / Math.max(1, list.limit)))
      if (page > totalPages) {
        setPage(totalPages)
      }
    }
  }, [list, page, query.isPlaceholderData])

  const create = useMutation({
    mutationFn: createProject,
    onSuccess: (_id, fields) => {
      setCreating(false)
      const matchesStatus = !status || status === fields.status
      const matchesSearch =
        !debouncedTerm || fields.name.toLowerCase().includes(debouncedTerm.toLowerCase())
      if (page > 1 && matchesStatus && matchesSearch) {
        setPage(1)
      }
      void client.invalidateQueries({ queryKey: listKey })
      void client.invalidateQueries({ queryKey: dashboardKey })
      toast('success', 'Project created.')
    },
    onError: (error) => toast('error', apiError(error)),
    onSettled: () => {
      createInFlightRef.current = false
    },
  })

  const openCreateModal = () => {
    create.reset()
    setCreating(true)
  }

  const closeCreateModal = () => {
    if (create.isPending || createInFlightRef.current) {
      return
    }
    create.reset()
    setCreating(false)
  }

  const handleCreateProject = (fields: ProjectFields) => {
    if (create.isPending || createInFlightRef.current) {
      return
    }
    createInFlightRef.current = true
    create.mutate(fields)
  }

  const handleStatusChange = (nextStatus: StatusFilter) => {
    if (nextStatus === status) {
      return
    }
    setStatus(nextStatus)
    setPage(1)
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('')
    setPage(1)
  }

  const handleOpenProject = (projectId: string) => {
    navigate(`/projects/${projectId}`)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  return (
    <div
      className={`mx-auto flex w-full max-w-[1280px] flex-1 flex-col ${
        compactMode ? 'gap-4' : 'gap-5'
      }`}
    >
      <ListingPageHeader
        title="Projects"
        description="Create, organize and manage your projects."
        icon={Folder}
        actionLabel="New project"
        actionButtonRef={newProjectButtonRef}
        compactMode={compactMode}
        onAction={openCreateModal}
      />

      <ListingSurface ariaLabel="Project list">
        <ListingStatusTabs
          ariaLabel="Filter projects by status"
          tabs={STATUS_TABS}
          activeValue={status}
          compactMode={compactMode}
          onChange={handleStatusChange}
        />

        <div
          className={`flex min-h-0 flex-1 flex-col ${
            compactMode ? 'gap-3 p-3.5 sm:p-4' : 'gap-4 p-4 sm:p-5'
          }`}
        >
          <div aria-label="Filter projects" className="shrink-0">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <ListingSearchInput
                id={searchId}
                label="Search projects"
                placeholder="Search by name..."
                value={search}
                onChange={setSearch}
              />

              <div className="flex w-full flex-wrap items-center justify-end gap-2.5 sm:w-auto">
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                  >
                    Clear filters
                  </button>
                )}

                {list && <ListingCountBadge total={list.total} singular="project" />}
              </div>
            </div>
          </div>

          {query.isPending ? (
            <ProjectsListSkeleton compactMode={compactMode} />
          ) : query.isError && !list ? (
            <ListingLoadError
              title="Could not load projects"
              message={apiError(query.error)}
              isFetching={query.isFetching}
              onRetry={() => void query.refetch()}
            />
          ) : list ? (
            <>
              {query.isError && (
                <ListingRefreshError
                  prefix="Could not refresh projects"
                  message={apiError(query.error)}
                  isFetching={query.isFetching}
                  onRetry={() => void query.refetch()}
                />
              )}

              {list.total === 0 ? (
                <ListingEmptyState
                  hasFilters={hasFilters}
                  compactMode={compactMode}
                  emptyIcon={Folder}
                  filteredTitle="No matching projects"
                  emptyTitle="No projects yet"
                  filteredDescription="No projects match your current search or status filter."
                  emptyDescription="Create your first project to organize tasks and collaborate with your team."
                  createLabel="New project"
                  onClearFilters={clearFilters}
                  onCreate={openCreateModal}
                />
              ) : !list.projects.length ? (
                <ProjectsListSkeleton compactMode={compactMode} />
              ) : (
                <>
                  <div
                    className={`flex-1 transition-opacity duration-150 ${
                      query.isPlaceholderData ? 'opacity-60' : ''
                    }`}
                  >
                    {/* Desktop & tablet table */}
                    <div className="hidden overflow-x-auto rounded-lg border border-slate-200/80 md:block">
                      <table className="w-full table-fixed border-collapse text-left">
                        <thead>
                          <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                            <th
                              scope="col"
                              className={`pl-4 pr-3 font-medium sm:pl-5 ${
                                compactMode ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Project name
                            </th>
                            <th
                              scope="col"
                              className={`w-[82px] px-2 font-medium xl:w-[116px] xl:px-3 ${
                                compactMode ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Role
                            </th>
                            <th
                              scope="col"
                              className={`w-[106px] px-2 font-medium xl:w-[140px] xl:px-3 ${
                                compactMode ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Members
                            </th>
                            <th
                              scope="col"
                              className={`w-[122px] px-2 font-medium xl:w-[144px] xl:px-3 ${
                                compactMode ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className={`w-[122px] px-2 font-medium xl:w-[154px] xl:px-3 ${
                                compactMode ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              Last updated
                            </th>
                            <th
                              scope="col"
                              className={`w-[32px] pl-1 pr-3 font-medium xl:w-[44px] xl:pr-5 ${
                                compactMode ? 'py-2' : 'py-2.5'
                              }`}
                            >
                              <span className="sr-only">Open project</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody
                          data-compact={compactMode}
                          className="divide-y divide-slate-100 bg-white"
                        >
                          {list.projects.map((project) => (
                            <ProjectTableRow
                              key={project._id}
                              project={project}
                              userId={currentUser?._id}
                              compactMode={compactMode}
                              onOpen={handleOpenProject}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile compact cards */}
                    <ul
                      data-compact={compactMode}
                      className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white md:hidden"
                    >
                      {list.projects.map((project) => (
                        <ProjectMobileCard
                          key={project._id}
                          project={project}
                          userId={currentUser?._id}
                          compactMode={compactMode}
                        />
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto border-t border-slate-100 pt-3.5">
                    <Pagination
                      page={page}
                      limit={list.limit}
                      total={list.total}
                      itemLabel="project"
                      bordered={false}
                      onChange={handlePageChange}
                    />
                  </div>
                </>
              )}
            </>
          ) : null}
        </div>
      </ListingSurface>

      {creating && (
        <CreateProjectModal
          pending={create.isPending}
          serverError={create.error}
          fallbackFocusRef={newProjectButtonRef}
          onSubmit={handleCreateProject}
          onClose={closeCreateModal}
        />
      )}
    </div>
  )
}
