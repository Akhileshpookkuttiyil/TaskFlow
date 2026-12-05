import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, Loader2, Lock, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import { Link } from 'react-router'
import { AuthFormField } from '../components/auth/AuthFormField'
import { api, apiError, apiFieldErrors, TOKEN_KEY, type ApiSuccessResponse } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { setAuthenticated, type User } from '../store/authSlice'
import { useAppDispatch } from '../store/hooks'

interface LoginPayload {
  email: string
  password: string
}

interface LoginErrors {
  email?: string
  password?: string
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const dispatch = useAppDispatch()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<LoginErrors>({})
  const submittingRef = useRef(false)
  const emailInputRef = useRef<HTMLInputElement>(null)
  const passwordInputRef = useRef<HTMLInputElement>(null)

  const loginMutation = useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const { data } = await api.post<ApiSuccessResponse<{ token: string; user: User }>>(
        '/auth/login',
        payload,
      )
      return data.data
    },
    onSuccess: ({ token, user }) => {
      void queryClient.cancelQueries()
      queryClient.clear()
      localStorage.setItem(TOKEN_KEY, token)
      dispatch(setAuthenticated(user))
      toast.success('Logged in successfully.')
    },
    onError: (error) => {
      toast.error(apiError(error))
    },
    onSettled: () => {
      submittingRef.current = false
    },
  })

  const serverFieldErrors = useMemo(
    () => (loginMutation.isError ? apiFieldErrors(loginMutation.error) : {}),
    [loginMutation.isError, loginMutation.error],
  )
  const emailError = errors.email ?? serverFieldErrors.email
  const passwordError = errors.password ?? serverFieldErrors.password
  const hasMappedServerError = Boolean(serverFieldErrors.email || serverFieldErrors.password)

  const clearFieldError = (field: keyof LoginErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (loginMutation.isError) {
      loginMutation.reset()
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (loginMutation.isPending || submittingRef.current) {
      return
    }

    const trimmedEmail = email.trim().toLowerCase()
    const nextErrors: LoginErrors = {}

    if (!SIMPLE_EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!password) {
      nextErrors.password = 'Enter your password.'
    }

    setErrors(nextErrors)
    loginMutation.reset()

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.email) {
        emailInputRef.current?.focus()
      } else if (nextErrors.password) {
        passwordInputRef.current?.focus()
      }
      return
    }

    submittingRef.current = true
    loginMutation.mutate({ email: trimmedEmail, password })
  }

  return (
    <div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[1.625rem]">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">Log in to your TaskFlow workspace.</p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-7 space-y-4">
        <AuthFormField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          disabled={loginMutation.isPending}
          value={email}
          error={emailError}
          inputRef={emailInputRef}
          icon={<Mail strokeWidth={1.75} className="h-4 w-4" />}
          onChange={(value) => {
            setEmail(value)
            clearFieldError('email')
          }}
        />

        <AuthFormField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          disabled={loginMutation.isPending}
          value={password}
          error={passwordError}
          inputRef={passwordInputRef}
          icon={<Lock strokeWidth={1.75} className="h-4 w-4" />}
          onChange={(value) => {
            setPassword(value)
            clearFieldError('password')
          }}
        />

        {loginMutation.isError && !hasMappedServerError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/75 px-3.5 py-2.5 text-sm leading-snug text-red-800"
          >
            <AlertCircle
              aria-hidden="true"
              strokeWidth={1.75}
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            />
            <span className="min-w-0 break-words">{apiError(loginMutation.error)}</span>
          </div>
        )}

        <div className="pt-1.5">
          <button
            type="submit"
            disabled={loginMutation.isPending}
            aria-busy={loginMutation.isPending}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-teal-800 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors duration-150 hover:bg-teal-900 active:bg-teal-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-teal-800"
          >
            {loginMutation.isPending && (
              <Loader2 aria-hidden="true" strokeWidth={2} className="h-4 w-4 animate-spin" />
            )}
            <span>{loginMutation.isPending ? 'Logging in…' : 'Log in'}</span>
          </button>
        </div>
      </form>

      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="cursor-pointer font-medium text-teal-700 transition-colors duration-150 hover:text-teal-800 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Create account
        </Link>
      </p>
    </div>
  )
}
