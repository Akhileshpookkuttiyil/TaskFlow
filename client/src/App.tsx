import { useEffect, useState } from 'react'
import axios from 'axios'
import { Toaster } from 'react-hot-toast'
import { Navigate, Route, Routes } from 'react-router'
import { GuestRoute } from './components/GuestRoute'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { api, TOKEN_KEY, type ApiSuccessResponse } from './lib/api'
import { queryClient } from './lib/queryClient'
import { DashboardPage } from './pages/DashboardPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { ProfilePage } from './pages/ProfilePage'
import { ProjectsPage } from './pages/ProjectsPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { RegisterPage } from './pages/RegisterPage'
import { TaskDetailPage } from './pages/TaskDetailPage'
import { TasksPage } from './pages/TasksPage'
import {
  setAnonymous,
  setAuthenticated,
  setChecking,
  setUnavailable,
  type User,
} from './store/authSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'
import { store } from './store/store'

function decodeTokenUserId(token: string): string | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3 || !parts[1]) {
      return null
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    const decoded = JSON.parse(new TextDecoder().decode(bytes)) as { userId?: unknown }
    return typeof decoded.userId === 'string' && decoded.userId ? decoded.userId : null
  } catch {
    return null
  }
}

function AuthBootstrap() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.auth.status)
  const [syncId, setSyncId] = useState(0)

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== TOKEN_KEY) {
        return
      }

      const nextToken = localStorage.getItem(TOKEN_KEY)
      if (!nextToken) {
        void queryClient.cancelQueries()
        queryClient.clear()
        dispatch(setAnonymous())
        return
      }

      // Keep the UI intact only for a same-user token rotation; otherwise re-bootstrap via /auth/me.
      const authState = store.getState().auth
      if (authState.status === 'authenticated') {
        const eventToken = event.newValue
        const nextUserId = decodeTokenUserId(nextToken)
        const eventUserId = eventToken ? decodeTokenUserId(eventToken) : null
        const isSameUserRotation =
          eventToken !== null &&
          nextUserId !== null &&
          nextUserId === authState.user._id &&
          eventUserId === authState.user._id

        if (isSameUserRotation) {
          return
        }
      }

      void queryClient.cancelQueries()
      queryClient.clear()
      dispatch(setChecking())
      setSyncId((count) => count + 1)
    }

    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('storage', handleStorage)
    }
  }, [dispatch])

  useEffect(() => {
    if (status !== 'checking') {
      return
    }

    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      dispatch(setAnonymous())
      return
    }

    let active = true
    const controller = new AbortController()

    api
      .get<ApiSuccessResponse<{ user: User }>>('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        if (!active || !localStorage.getItem(TOKEN_KEY)) {
          return
        }
        dispatch(setAuthenticated(data.data.user))
      })
      .catch((error: unknown) => {
        if (!active || axios.isCancel(error) || !localStorage.getItem(TOKEN_KEY)) {
          return
        }
        // 401 is handled by the Axios response interceptor in lib/api.ts.
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          return
        }
        dispatch(setUnavailable())
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [dispatch, status, syncId])

  return null
}

export function App() {
  return (
    <>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <AuthBootstrap />
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/" element={<LandingPage />} />
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/:id" element={<TaskDetailPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
