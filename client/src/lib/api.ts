import axios, { type InternalAxiosRequestConfig } from 'axios'
import { setAnonymous, setAuthenticated, type User } from '../store/authSlice'
import { store } from '../store/store'
import { queryClient } from './queryClient'

export const TOKEN_KEY = 'taskflow.token'

const AUTH_REFRESH_SKIP_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
]

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

export interface ApiSuccessResponse<T> {
  success: true
  data: T
}

interface ApiErrorResponse {
  error?: {
    code?: string
    message?: string
    details?: Array<{ field?: string; message?: string }>
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
  withCredentials: true,
})

let refreshPromise: Promise<string | null> | null = null

function shouldSkipRefresh(url?: string): boolean {
  if (!url) {
    return false
  }
  const path = url.split('?')[0]
  return AUTH_REFRESH_SKIP_PATHS.some(
    (authPath) => path === authPath || path.endsWith(authPath),
  )
}

export function clearAuthState(): void {
  localStorage.removeItem(TOKEN_KEY)
  void queryClient.cancelQueries()
  queryClient.clear()
  store.dispatch(setAnonymous())
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<ApiSuccessResponse<{ accessToken: string; user: User }>>('/auth/refresh')
      .then(({ data }) => {
        const { accessToken, user } = data.data
        // Guard against a logout that completed while the refresh was in flight.
        if (!localStorage.getItem(TOKEN_KEY)) {
          return null
        }
        const previousUserId = store.getState().auth.user?._id
        if (previousUserId && previousUserId !== user._id) {
          void queryClient.cancelQueries()
          queryClient.clear()
        }
        localStorage.setItem(TOKEN_KEY, accessToken)
        store.dispatch(setAuthenticated(user))
        return accessToken
      })
      .catch(() => {
        clearAuthState()
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(error)
    }

    const originalRequest = error.config as RetryableRequestConfig
    if (error.response?.status !== 401 || shouldSkipRefresh(originalRequest.url)) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      if (localStorage.getItem(TOKEN_KEY)) {
        clearAuthState()
      }
      return Promise.reject(error)
    }

    const currentToken = localStorage.getItem(TOKEN_KEY)
    if (!currentToken) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    const sentAuthHeader = originalRequest.headers.Authorization
    const newToken =
      typeof sentAuthHeader === 'string' && sentAuthHeader !== `Bearer ${currentToken}`
        ? currentToken
        : await refreshAccessToken()

    if (!newToken) {
      return Promise.reject(error)
    }

    originalRequest.headers.Authorization = `Bearer ${newToken}`
    return api(originalRequest)
  },
)

export function shouldRetryApiQuery(failureCount: number, error: unknown): boolean {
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

export function apiFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return {}
  }
  const details = error.response?.data?.error?.details
  if (!Array.isArray(details)) {
    return {}
  }
  const fieldErrors: Record<string, string> = {}
  for (const item of details) {
    if (item.field && item.message && !(item.field in fieldErrors)) {
      fieldErrors[item.field] = item.message
    }
  }
  return fieldErrors
}

export function apiError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const reason = error.response?.data?.error
    return (
      reason?.details?.[0]?.message ??
      reason?.message ??
      'Could not reach TaskFlow. Please try again.'
    )
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'The request failed. Please try again.'
}
