import { api, type ApiSuccessResponse } from './api'
import type { User } from '../store/authSlice'

export const statuses = { active: 'Active', 'on-hold': 'On hold', completed: 'Completed' } as const
export type Status = keyof typeof statuses
export type StatusFilter = '' | Status
export interface ProjectFields {
  name: string
  description: string
  status: Status
}
export interface ProjectBase extends ProjectFields {
  _id: string
}
export interface Project extends ProjectBase {
  owner?: string
  members?: string[]
  createdAt?: string
  updatedAt?: string
}

export function projectStatusBadgeClass(status: Status): string {
  switch (status) {
    case 'active':
      return 'bg-teal-50 text-teal-800 border border-teal-200'
    case 'on-hold':
      return 'bg-amber-50 text-amber-800 border border-amber-200'
    case 'completed':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200'
  }
}
export interface ProjectDetail extends ProjectBase {
  owner: User
  members: User[]
}
interface ProjectList {
  projects: Project[]
  total: number
  limit: number
  page: number
}
export const listKey = ['projects', 'list'] as const
export const allProjectsKey = [...listKey, 'all'] as const
export const detailKey = (id: string) => ['projects', 'detail', id] as const

const ALL_PROJECTS_LIMIT = 100

export async function listProjects(page: number, search: string, status: StatusFilter, signal: AbortSignal) {
  const { data } = await api.get<ApiSuccessResponse<ProjectList>>('/projects', {
    params: { page, limit: 10, search: search || undefined, status: status || undefined }, signal,
  })
  return data.data
}

export async function listAllProjects(signal?: AbortSignal): Promise<Project[]> {
  const first = await api.get<ApiSuccessResponse<ProjectList>>('/projects', {
    params: { page: 1, limit: ALL_PROJECTS_LIMIT },
    signal,
  })
  const { projects, total, limit } = first.data.data
  const totalPages = Math.ceil(total / limit)

  if (totalPages <= 1) {
    return projects
  }

  const byId = new Map<string, Project>()
  for (const project of projects) {
    byId.set(project._id, project)
  }

  for (let page = 2; page <= totalPages; page += 1) {
    const response = await api.get<ApiSuccessResponse<ProjectList>>('/projects', {
      params: { page, limit: ALL_PROJECTS_LIMIT },
      signal,
    })
    for (const project of response.data.data.projects) {
      byId.set(project._id, project)
    }
  }

  return Array.from(byId.values())
}

export async function getProject(id: string, signal: AbortSignal) {
  const { data } = await api.get<ApiSuccessResponse<{ project: ProjectDetail }>>(`/projects/${id}`, { signal })
  return data.data.project
}

export async function createProject(fields: ProjectFields) {
  const { data } = await api.post<ApiSuccessResponse<{ project: Project }>>('/projects', fields)
  return data.data.project._id
}

export const updateProject = (id: string, fields: ProjectFields) => api.patch(`/projects/${id}`, fields)
export const addMember = (id: string, email: string) => api.post(`/projects/${id}/members`, { email })
export const deleteProject = (id: string) => api.delete(`/projects/${id}`)
