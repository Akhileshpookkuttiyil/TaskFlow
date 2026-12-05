import {
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  Folder,
  Paperclip,
  type LucideIcon,
} from 'lucide-react'

interface SampleTask {
  title: string
  attachments: number
  status: 'Pending' | 'In progress' | 'Completed'
  statusBadgeClass: string
  statusIconClass: string
  statusIcon: LucideIcon
}

const SAMPLE_TASKS: SampleTask[] = [
  {
    title: 'Finalize Q2 release checklist',
    attachments: 2,
    status: 'In progress',
    statusBadgeClass: 'border-sky-200/80 bg-sky-50/75 text-sky-700',
    statusIconClass: 'text-sky-600',
    statusIcon: CircleDot,
  },
  {
    title: 'Upload onboarding specification',
    attachments: 1,
    status: 'Pending',
    statusBadgeClass: 'border-slate-200/90 bg-slate-50 text-slate-600',
    statusIconClass: 'text-slate-400',
    statusIcon: Clock,
  },
  {
    title: 'Confirm QA member permissions',
    attachments: 3,
    status: 'Completed',
    statusBadgeClass: 'border-emerald-200/80 bg-emerald-50/75 text-emerald-700',
    statusIconClass: 'text-emerald-600',
    statusIcon: CheckCircle2,
  },
]

const STATUS_TABS = ['All tasks', 'Pending', 'In progress', 'Completed'] as const

export function AuthWorkspaceGraphic() {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] select-none"
    >
      {/* Project header */}
      <div className="flex items-center justify-between gap-2.5 border-b border-slate-100 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700">
            <Folder strokeWidth={1.75} className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold tracking-tight text-slate-900">
              Website redesign
            </p>
            <p className="truncate text-[11px] text-slate-500">Product team · 3 tasks</p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50/75 px-2 py-0.5 text-[11px] font-medium text-teal-700">
          <CircleDot strokeWidth={1.75} className="h-3 w-3 text-teal-600" />
          <span>Active</span>
        </span>
      </div>

      {/* Status tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto border-b border-slate-200/80 px-3.5 text-[10.5px] font-medium lg:gap-3 lg:text-[11px]">
        {STATUS_TABS.map((tab, index) => (
          <span
            key={tab}
            className={`relative shrink-0 whitespace-nowrap py-2 ${
              index === 0
                ? 'text-teal-800 after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-teal-700 after:content-[""]'
                : 'text-slate-500'
            }`}
          >
            {tab}
          </span>
        ))}
      </div>

      {/* Date range filter strip */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/50 px-3.5 py-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50/80 px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-teal-800">
          <Calendar strokeWidth={1.75} className="h-3 w-3 shrink-0 text-teal-700" />
          <span>May 10 – May 24</span>
        </span>
        <span className="text-[10.5px] font-medium tabular-nums text-slate-500">3 tasks</span>
      </div>

      {/* Task rows */}
      <div className="divide-y divide-slate-100">
        {SAMPLE_TASKS.map((task) => {
          const StatusIcon = task.statusIcon
          return (
            <div
              key={task.title}
              className="flex items-center justify-between gap-2.5 px-3.5 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-900">{task.title}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] tabular-nums text-slate-500">
                  <Paperclip strokeWidth={1.75} className="h-3 w-3 shrink-0 text-slate-400" />
                  <span>
                    {task.attachments} {task.attachments === 1 ? 'file' : 'files'}
                  </span>
                </p>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium leading-4 ${task.statusBadgeClass}`}
              >
                <StatusIcon
                  strokeWidth={1.75}
                  className={`h-3 w-3 shrink-0 ${task.statusIconClass}`}
                />
                <span>{task.status}</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
