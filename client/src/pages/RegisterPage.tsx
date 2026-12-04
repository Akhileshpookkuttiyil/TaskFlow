import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { AuthFormField } from '../components/auth/AuthFormField'
import {
  AlertCircleIcon,
  LockIcon,
  MailIcon,
  SpinnerIcon,
  UserIcon,
} from '../components/auth/AuthIcons'
import { useToast } from '../components/Toast'
import { api, apiError, apiFieldErrors, TOKEN_KEY, type ApiSuccessResponse } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { setAuthenticated, type User } from '../store/authSlice'
import { useAppDispatch } from '../store/hooks'

interface RegisterPayload {
  name: string
  email: string
  password: string
}

interface RegisterErrors {
  name?: string
  email?: string
  password?: string
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RegisterPage() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<RegisterErrors>({})
  const submittingRef = useRef(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const emailInputRef = useRef<HTMLInputElement>(null)
  const passwordInputRef = useRef<HTMLInputElement>(null)

  const registerMutation = useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const { data } = await api.post<ApiSuccessResponse<{ token: string; user: User }>>(
        '/auth/register',
        payload,
      )
      return data.data
    },
    onSuccess: ({ token, user }) => {
      queryClient.clear()
      localStorage.setItem(TOKEN_KEY, token)
      dispatch(setAuthenticated(user))
      toast('success', 'Account created.')
    },
    onError: (error) => {
      toast('error', apiError(error))
    },
    onSettled: () => {
      submittingRef.current = false
    },
  })

  const serverFieldErrors = useMemo(
    () => (registerMutation.isError ? apiFieldErrors(registerMutation.error) : {}),
    [registerMutation.isError, registerMutation.error],
  )
  const nameError = errors.name ?? serverFieldErrors.name
  const emailError = errors.email ?? serverFieldErrors.email
  const passwordError = errors.password ?? serverFieldErrors.password
  const hasMappedServerError = Boolean(
    serverFieldErrors.name || serverFieldErrors.email || serverFieldErrors.password,
  )

  const clearFieldError = (field: keyof RegisterErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (registerMutation.isError) {
      registerMutation.reset()
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (registerMutation.isPending || submittingRef.current) {
      return
    }

    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()
    const nextErrors: RegisterErrors = {}

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      nextErrors.name = 'Name must be between 2 and 50 characters.'
    }
    if (!SIMPLE_EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 6 || password.length > 128) {
      nextErrors.password = 'Password must be between 6 and 128 characters.'
    }

    setErrors(nextErrors)
    registerMutation.reset()

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) {
        nameInputRef.current?.focus()
      } else if (nextErrors.email) {
        emailInputRef.current?.focus()
      } else if (nextErrors.password) {
        passwordInputRef.current?.focus()
      }
      return
    }

    submittingRef.current = true
    registerMutation.mutate({
      name: trimmedName,
      email: trimmedEmail,
      password,
    })
  }

  return (
    <div>
      <div>
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-[-0.028em] text-[#141923] sm:text-[1.875rem]">
          Create your account
        </h1>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#526071]">
          Start organizing your work with TaskFlow.
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
        <AuthFormField
          id="name"
          name="name"
          label="Name"
          type="text"
          autoComplete="name"
          placeholder="Your full name"
          required
          disabled={registerMutation.isPending}
          value={name}
          error={nameError}
          inputRef={nameInputRef}
          icon={<UserIcon className="h-[17px] w-[17px]" />}
          onChange={(value) => {
            setName(value)
            clearFieldError('name')
          }}
        />

        <AuthFormField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          disabled={registerMutation.isPending}
          value={email}
          error={emailError}
          inputRef={emailInputRef}
          icon={<MailIcon className="h-[17px] w-[17px]" />}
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
          autoComplete="new-password"
          placeholder="At least 6 characters"
          required
          disabled={registerMutation.isPending}
          value={password}
          error={passwordError}
          inputRef={passwordInputRef}
          icon={<LockIcon className="h-[17px] w-[17px]" />}
          onChange={(value) => {
            setPassword(value)
            clearFieldError('password')
          }}
        />

        {registerMutation.isError && !hasMappedServerError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[8px] border border-[#F3C6C6] bg-[#FEF3F2] px-3.5 py-2.5 text-[13.5px] leading-snug text-[#991B1B]"
          >
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" />
            <span className="min-w-0 break-words">{apiError(registerMutation.error)}</span>
          </div>
        )}

        <div className="pt-1.5">
          <button
            type="submit"
            disabled={registerMutation.isPending}
            aria-busy={registerMutation.isPending}
            className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#4A6B82] px-4 text-[14.5px] font-medium text-white shadow-[0_1px_2px_rgba(20,33,48,0.1)] transition-colors duration-150 hover:bg-[#3E5C71] active:bg-[#354F61] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82] disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:bg-[#4A6B82]"
          >
            {registerMutation.isPending && <SpinnerIcon className="h-4 w-4" />}
            <span>{registerMutation.isPending ? 'Creating account…' : 'Create account'}</span>
          </button>
        </div>
      </form>

      <p className="mt-5 text-center text-[14px] text-[#526071]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-[#4A6B82] transition-colors duration-150 hover:text-[#354F61] hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A6B82]"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}
