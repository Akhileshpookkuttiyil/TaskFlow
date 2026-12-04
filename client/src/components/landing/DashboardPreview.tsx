import type { ReactNode } from 'react'
import {
  CalendarIcon,
  ChartBarIcon,
  CheckCircleIcon,
  FolderIcon,
  LayoutGridIcon,
  TaskFlowMark,
  UserCircleIcon,
  UsersIcon,
} from './LandingIcons'

interface PreviewMetric {
  label: string
  value: number
  icon: ReactNode
}

interface PreviewProject {
  name: string
  progress: number
}

interface PreviewStatusMetric {
  label: string
  count: number
  heightPercent: number
  barClass: string
  dotClass: string
}

interface PreviewTask {
  title: string
  project: string
  priority: 'High' | 'Medium' | 'Low'
  dueDate: string
  status: 'Pending' | 'In progress' | 'Completed'
  statusClass: string
}

const PREVIEW_METRICS: PreviewMetric[] = [
  { label: 'Active projects', value: 4, icon: <FolderIcon className="h-4 w-4 text-[#3B4A5A]" /> },
  { label: 'Total tasks', value: 18, icon: <CheckCircleIcon className="h-4 w-4 text-[#3B4A5A]" /> },
  { label: 'Assigned to me', value: 7, icon: <UsersIcon className="h-4 w-4 text-[#3B4A5A]" /> },
]

const PREVIEW_PROJECTS: PreviewProject[] = [
  { name: 'Website redesign', progress: 80 },
  { name: 'Product launch', progress: 62 },
  { name: 'Mobile onboarding', progress: 44 },
]

const PREVIEW_STATUS_METRICS: PreviewStatusMetric[] = [
  {
    label: 'Pending',
    count: 4,
    heightPercent: 48,
    barClass: 'bg-[#AEC2D2]',
    dotClass: 'bg-[#94A9BC]',
  },
  {
    label: 'In progress',
    count: 6,
    heightPercent: 72,
    barClass: 'bg-[#7395B0]',
    dotClass: 'bg-[#6488A5]',
  },
  {
    label: 'Completed',
    count: 8,
    heightPercent: 96,
    barClass: 'bg-[#4A6B82]',
    dotClass: 'bg-[#4A6B82]',
  },
]

const PREVIEW_TASKS: PreviewTask[] = [
  {
    title: 'Finalize landing copy',
    project: 'Website redesign',
    priority: 'High',
    dueDate: 'May 14',
    status: 'In progress',
    statusClass: 'bg-[#E9F0F6] text-[#3B5970]',
  },
  {
    title: 'Invite QA members',
    project: 'Product launch',
    priority: 'Medium',
    dueDate: 'May 10',
    status: 'Completed',
    statusClass: 'bg-[#EAF3EE] text-[#2F634D]',
  },
  {
    title: 'Review API responses',
    project: 'Mobile onboarding',
    priority: 'Low',
    dueDate: 'May 18',
    status: 'Pending',
    statusClass: 'bg-[#EEF2F6] text-[#475569]',
  },
]

export function DashboardPreview() {
  return (
    <div
      className="relative mx-auto w-full max-w-[740px] select-none py-1 sm:py-1.5"
      aria-label="TaskFlow workspace dashboard preview"
      role="img"
    >
      {/* Delicate geometric circle arc behind top-right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 360"
        fill="none"
        className="pointer-events-none absolute -top-10 -right-10 hidden h-[260px] w-[260px] sm:block xl:-top-12 xl:-right-12 xl:h-[300px] xl:w-[300px]"
      >
        <circle
          cx="180"
          cy="180"
          r="174"
          stroke="#95A5B6"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
      </svg>

      {/* Overlapping tilted steel-blue backing plate */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 inset-y-0.5 rotate-[2deg] rounded-[20px] bg-[#BAC9D7] shadow-[0_12px_28px_-14px_rgba(30,48,68,0.2)] sm:inset-x-3.5 sm:inset-y-0 sm:rotate-[4.5deg]"
      />

      {/* Elevated application frame */}
      <div className="relative overflow-hidden rounded-[18px] border border-white/95 bg-[#F6F8FA] p-2 shadow-[0_22px_50px_-16px_rgba(20,33,48,0.17),0_4px_16px_-6px_rgba(20,33,48,0.06)] ring-1 ring-[#DCE4ED] sm:p-2.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-2.5">
          {/* Dark sidebar (compact bar on mobile, proportional sidebar on sm+) */}
          <div className="flex shrink-0 flex-row items-center justify-between rounded-[12px] bg-[#212A32] px-3 py-2 text-white sm:w-[128px] sm:flex-col sm:items-stretch sm:justify-between sm:p-2.5 xl:w-[146px] xl:p-3">
            <div className="flex items-center gap-2.5 sm:block">
              <div className="flex items-center gap-2 px-0.5">
                <TaskFlowMark inverted className="h-3.5 w-4" />
                <span className="text-[12.5px] font-semibold tracking-tight text-white xl:text-[13.5px]">
                  TaskFlow
                </span>
              </div>

              <div className="hidden sm:mt-4 sm:block sm:space-y-0.5">
                <div className="flex items-center gap-2 rounded-lg bg-[#384B5C] px-2.5 py-1.5 text-[11px] font-medium text-white xl:text-[12px]">
                  <LayoutGridIcon className="h-3.5 w-3.5 text-white" />
                  <span>Dashboard</span>
                </div>

                <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#B8C5D1] xl:text-[12px]">
                  <FolderIcon className="h-3.5 w-3.5 text-[#B8C5D1]" />
                  <span>Projects</span>
                </div>

                <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#B8C5D1] xl:text-[12px]">
                  <CheckCircleIcon className="h-3.5 w-3.5 text-[#B8C5D1]" />
                  <span>Tasks</span>
                </div>
              </div>
            </div>

            {/* Mobile compact nav labels */}
            <div className="flex items-center gap-1 text-[10.5px] font-medium sm:hidden">
              <span className="rounded-md bg-[#384B5C] px-2 py-0.5 text-white">Dashboard</span>
              <span className="px-1.5 py-0.5 text-[#B8C5D1]">Projects</span>
              <span className="px-1.5 py-0.5 text-[#B8C5D1]">Tasks</span>
            </div>

            {/* Bottom Profile anchor */}
            <div className="hidden items-center gap-2 border-t border-white/10 px-2.5 pt-2 text-[11px] font-medium text-[#A9B8C6] sm:flex xl:text-[12px]">
              <UserCircleIcon className="h-3.5 w-3.5 text-[#A9B8C6]" />
              <span>Profile</span>
            </div>
          </div>

          {/* Main preview canvas */}
          <div className="min-w-0 flex-1 space-y-2 px-0.5 py-0.5 sm:px-1">
            {/* Preview header */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[15px] font-bold leading-tight tracking-[-0.02em] text-[#151C24] xl:text-[17.5px]">
                  Dashboard
                </p>
                <p className="mt-0.5 text-[10.5px] text-[#64748B] xl:text-[11.5px]">
                  Track active projects, assigned tasks, and team progress.
                </p>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[#475569] sm:inline-flex">
                <CalendarIcon className="h-3 w-3 text-[#4A6B82]" />
                Workspace
              </span>
            </div>

            {/* Summary metric cards */}
            <div className="grid grid-cols-3 gap-2">
              {PREVIEW_METRICS.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-[#E4E9F0] bg-white p-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:p-2.5"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F1F5F9]">
                    {metric.icon}
                  </div>
                  <p className="mt-1.5 text-[17px] font-bold leading-none tabular-nums text-[#151C24] xl:text-[20px]">
                    {metric.value}
                  </p>
                  <p className="mt-1 truncate text-[10px] font-medium text-[#64748B] xl:text-[11px]">
                    {metric.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Middle row: My Projects + Task status */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              {/* My Projects */}
              <div className="rounded-xl border border-[#E4E9F0] bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:col-span-7 xl:p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold text-[#161D26] xl:text-[12.5px]">
                    My Projects
                  </p>
                  <span className="text-[10px] font-medium text-[#4A6B82] xl:text-[11px]">
                    4 active
                  </span>
                </div>

                <div className="mt-2 space-y-2 xl:mt-2.5 xl:space-y-2.5">
                  {PREVIEW_PROJECTS.map((project) => (
                    <div key={project.name} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <FolderIcon className="h-3.5 w-3.5 text-[#64748B]" />
                          <span className="truncate text-[11px] font-medium text-[#1E293B] xl:text-[12px]">
                            {project.name}
                          </span>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold tabular-nums text-[#475569] xl:text-[11px]">
                          {project.progress}%
                        </span>
                      </div>
                      <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#E8EEF4]">
                        <div
                          className="h-full rounded-full bg-[#5E829D]"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Task status indicators (Pending, In progress, Completed) */}
              <div className="flex flex-col justify-between rounded-xl border border-[#E4E9F0] bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:col-span-5 xl:p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#161D26] xl:text-[12.5px]">
                    <ChartBarIcon className="h-3.5 w-3.5 text-[#4A6B82]" />
                    <span>Task status</span>
                  </span>
                  <span className="text-[10px] font-medium tabular-nums text-[#64748B] xl:text-[11px]">
                    18 total
                  </span>
                </div>

                {/* Vertical rounded steel-blue progress bars */}
                <div className="mt-1.5 flex h-[48px] items-end justify-between gap-2.5 border-b border-[#EDF1F5] px-1.5 pt-1 xl:h-[54px]">
                  {PREVIEW_STATUS_METRICS.map((item) => (
                    <div key={item.label} className="flex h-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-[5px] ${item.barClass}`}
                        style={{ height: `${item.heightPercent}%` }}
                      />
                    </div>
                  ))}
                </div>

                {/* Clear Pending / In progress / Completed breakdown */}
                <div className="mt-1.5 space-y-0.5">
                  {PREVIEW_STATUS_METRICS.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 text-[10px] xl:text-[11px]"
                    >
                      <span className="flex min-w-0 items-center gap-1.5 font-medium text-[#526071]">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.dotClass}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#1E293B]">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom row: Recent Tasks */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11.5px] font-semibold text-[#161D26] xl:text-[12.5px]">
                  Recent Tasks
                </p>
                <span className="text-[10px] font-medium text-[#64748B] xl:text-[11px]">
                  Latest updates
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {PREVIEW_TASKS.map((task) => (
                  <div
                    key={task.title}
                    className="flex flex-col justify-between rounded-xl border border-[#E4E9F0] bg-white p-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:p-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F1F5F9] text-[#475569]">
                          <CheckCircleIcon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-[9.5px] font-medium text-[#64748B] xl:text-[10px]">
                          {task.priority}
                        </span>
                      </div>

                      <p className="mt-1.5 truncate text-[11px] font-semibold text-[#161D26] xl:text-[11.5px]">
                        {task.title}
                      </p>
                      <p className="mt-0.5 truncate text-[9.5px] text-[#64748B] xl:text-[10.5px]">
                        {task.project}
                      </p>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 pt-0.5">
                      <span className="inline-flex items-center gap-1 text-[9.5px] text-[#64748B] xl:text-[10px]">
                        <CalendarIcon className="h-2.5 w-2.5 text-[#7B8B9C]" />
                        <span>{task.dueDate}</span>
                      </span>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold xl:text-[10px] ${task.statusClass}`}
                      >
                        {task.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
