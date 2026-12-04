import { useEffect } from 'react'
import axios from 'axios'
import { Navigate, Route, Routes } from 'react-router'
import { GuestRoute } from './components/GuestRoute'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ToastProvider } from './components/Toast'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { api, TOKEN_KEY, type ApiSuccessResponse } from './lib/api'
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
  setUnavailable,
  type User,
} from './store/authSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'

function AuthBootstrap() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.auth.status)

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
        dispatch(setAuthenticated(data.data.user))
      })
      .catch((error: unknown) => {
        if (axios.isCancel(error)) {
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
  }, [dispatch, status])

  return null
}

export function App() {
  return (
    <ToastProvider>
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
    </ToastProvider>
  )
}
