import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useToast } from '../components/Toast'
import { api, apiError, TOKEN_KEY, type ApiSuccessResponse } from '../lib/api'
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

  const registerMutation = useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const { data } = await api.post<ApiSuccessResponse<{ token: string; user: User }>>(
        '/auth/register',
        payload,
      )
      return data.data
    },
    onSuccess: ({ token, user }) => {
      localStorage.setItem(TOKEN_KEY, token)
      dispatch(setAuthenticated(user))
      toast('success', 'Account created.')
    },
    onError: (error) => {
      toast('error', apiError(error))
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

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
      return
    }

    registerMutation.mutate({
      name: trimmedName,
      email: trimmedEmail,
      password,
    })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Create an account</h1>
        <p className="mt-1 text-sm text-slate-600">Get started with TaskFlow.</p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">
            Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            disabled={registerMutation.isPending}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 disabled:bg-slate-100"
          />
          {errors.name && (
            <p id="name-error" className="mt-1 text-sm text-red-700">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={registerMutation.isPending}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 disabled:bg-slate-100"
          />
          {errors.email && (
            <p id="email-error" className="mt-1 text-sm text-red-700">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            disabled={registerMutation.isPending}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 disabled:bg-slate-100"
          />
          {errors.password && (
            <p id="password-error" className="mt-1 text-sm text-red-700">
              {errors.password}
            </p>
          )}
        </div>

        {registerMutation.isError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {apiError(registerMutation.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {registerMutation.isPending ? 'Creating account…' : 'Register'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-teal-800 underline hover:text-teal-700">
          Log in
        </Link>
      </p>
    </div>
  )
}
