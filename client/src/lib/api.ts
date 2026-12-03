import axios from 'axios'
import { setAnonymous } from '../store/authSlice'
import { store } from '../store/store'
import { queryClient } from './queryClient'

export const TOKEN_KEY = 'taskflow.token'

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
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      localStorage.getItem(TOKEN_KEY)
    ) {
      localStorage.removeItem(TOKEN_KEY)
      queryClient.clear()
      store.dispatch(setAnonymous())
    }
    return Promise.reject(error)
  },
)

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
