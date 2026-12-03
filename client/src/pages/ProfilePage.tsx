import { useMutation } from '@tanstack/react-query'
import { useToast } from '../components/Toast'
import { api, TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { setAnonymous } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const toast = useToast()
  const user = useAppSelector((state) => state.auth.user)

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      localStorage.removeItem(TOKEN_KEY)
      queryClient.clear()
      dispatch(setAnonymous())
      toast('success', 'Logged out.')
    },
  })

  if (!user) {
    return null
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-600">Manage your TaskFlow account details.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="divide-y divide-slate-100">
          <div className="py-3 first:pt-0">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Name</dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">{user.name}</dd>
          </div>
          <div className="py-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Email</dt>
            <dd className="mt-1 break-words text-sm font-medium text-slate-900">{user.email}</dd>
          </div>
          {user.createdAt && (
            <div className="py-3 last:pb-0">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Member since
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {new Date(user.createdAt).toLocaleDateString()}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {logoutMutation.isPending ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </section>
    </div>
  )
}
