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

function AuthBootstrap() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.auth.status)
  const [syncId, setSyncId] = useState(0)

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== TOKEN_KEY) {
        return
      }

      void queryClient.cancelQueries()
      queryClient.clear()

      const nextToken = localStorage.getItem(TOKEN_KEY)
      if (!nextToken) {
        dispatch(setAnonymous())
        return
      }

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

    const controller = new AbortController()

    api
      .get<ApiSuccessResponse<{ user: User }>>('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        if (localStorage.getItem(TOKEN_KEY) !== token) {
          return
        }
        dispatch(setAuthenticated(data.data.user))
      })
      .catch((error: unknown) => {
        if (axios.isCancel(error) || localStorage.getItem(TOKEN_KEY) !== token) {
          return
        }
        // 401 is handled by the Axios response interceptor in lib/api.ts.
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          return
        }
        dispatch(setUnavailable())
      })

    return () => {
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
