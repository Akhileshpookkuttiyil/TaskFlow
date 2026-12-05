import { useId, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Calendar, LogOut, Mail, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router'
import { api, TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { setAnonymous } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSidebarOpen } from '../store/uiSlice'

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatMemberSince(createdAt?: string): string {
  if (!createdAt) {
    return '—'
  }
  const parsed = new Date(createdAt)
  if (Number.isNaN(parsed.getTime())) {
    return '—'
  }
  const day = String(parsed.getDate()).padStart(2, '0')
  const month = SHORT_MONTHS[parsed.getMonth()]
  const year = parsed.getFullYear()
  return `${day} ${month} ${year}`
}

function ProfileSummaryAccent() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 120"
      fill="none"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-44 select-none sm:w-64"
    >
      <path
        d="M44 120C96 64 156 48 214 50C258 51 292 28 320 0V120H44Z"
        fill="#CCFBF1"
        fillOpacity="0.34"
      />
      <path
        d="M112 120C158 76 212 64 268 62C288 61 306 54 320 44V120H112Z"
        fill="#99F6E4"
        fillOpacity="0.24"
      />
    </svg>
  )
}

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((state) => state.auth.user)
  const accountInfoHeadingId = useId()
  const logoutInFlightRef = useRef(false)

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      logoutInFlightRef.current = false
      localStorage.removeItem(TOKEN_KEY)
      void queryClient.cancelQueries()
      queryClient.clear()
      dispatch(setSidebarOpen(false))
      navigate('/', { replace: true })
      dispatch(setAnonymous())
      toast.success('Logged out.')
    },
  })

  const handleLogoutClick = () => {
    if (logoutMutation.isPending || logoutInFlightRef.current) {
      return
    }
    logoutInFlightRef.current = true
    logoutMutation.mutate()
  }

  if (!user) {
    return null
  }

  const initials = getUserInitials(user.name)
  const formattedMemberSince = formatMemberSince(user.createdAt)
  const hasValidCreatedAt = Boolean(user.createdAt && formattedMemberSince !== '—')

  const rowClassName =
    'grid grid-cols-1 gap-1 py-3.5 first:pt-1.5 last:pb-0.5 sm:grid-cols-[190px_minmax(0,1fr)] sm:items-start sm:gap-4 md:grid-cols-[210px_minmax(0,1fr)]'

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1280px]">
      <div className="w-full max-w-2xl space-y-5">
        <header className="space-y-0.5">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Profile</h1>
          <p className="text-sm text-slate-500">View your TaskFlow account details.</p>
        </header>

        <section
          aria-label="Profile summary"
          className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6 sm:py-5"
        >
          <ProfileSummaryAccent />
          <div className="relative z-10 flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-teal-200/70 bg-teal-50 text-xl font-semibold tracking-tight text-teal-800"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="break-words [overflow-wrap:anywhere] text-base font-semibold leading-snug text-slate-900 sm:text-[17px]">
                {user.name}
              </h2>
              <p className="break-words [overflow-wrap:anywhere] text-sm text-slate-500">
                {user.email}
              </p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby={accountInfoHeadingId}
          className="rounded-xl border border-slate-200/90 bg-white px-5 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6"
        >
          <h2
            id={accountInfoHeadingId}
            className="text-[15px] font-semibold tracking-tight text-slate-900"
          >
            Account Information
          </h2>

          <dl className="mt-3.5 divide-y divide-slate-100">
            <div className={rowClassName}>
              <dt className="flex items-center gap-2.5 text-sm leading-5 font-normal text-slate-500">
                <User
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-4 w-4 shrink-0 text-slate-400"
                />
                <span>Full name</span>
              </dt>
              <dd className="min-w-0 break-words [overflow-wrap:anywhere] pl-[26px] text-sm leading-5 font-medium text-slate-800 sm:pl-0">
                {user.name}
              </dd>
            </div>

            <div className={rowClassName}>
              <dt className="flex items-center gap-2.5 text-sm leading-5 font-normal text-slate-500">
                <Mail
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-4 w-4 shrink-0 text-slate-400"
                />
                <span>Email address</span>
              </dt>
              <dd className="min-w-0 break-words [overflow-wrap:anywhere] pl-[26px] text-sm leading-5 font-medium text-slate-800 sm:pl-0">
                {user.email}
              </dd>
            </div>

            <div className={rowClassName}>
              <dt className="flex items-center gap-2.5 text-sm leading-5 font-normal text-slate-500">
                <Calendar
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="h-4 w-4 shrink-0 text-slate-400"
                />
                <span>Member since</span>
              </dt>
              <dd className="min-w-0 pl-[26px] text-sm leading-5 font-medium tabular-nums text-slate-800 sm:pl-0">
                {hasValidCreatedAt ? (
                  <time dateTime={user.createdAt}>{formattedMemberSince}</time>
                ) : (
                  formattedMemberSince
                )}
              </dd>
            </div>
          </dl>
        </section>

        <div>
          <button
            type="button"
            disabled={logoutMutation.isPending}
            aria-busy={logoutMutation.isPending}
            onClick={handleLogoutClick}
            className="group inline-flex items-center gap-2 rounded-lg border border-slate-300/90 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut
              aria-hidden="true"
              strokeWidth={1.75}
              className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-slate-700"
            />
            <span>{logoutMutation.isPending ? 'Logging out…' : 'Log out'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
