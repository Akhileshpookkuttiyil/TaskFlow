import { CheckIcon, FolderIcon } from '../landing/LandingIcons'

interface SampleTask {
  title: string
  status: 'Completed' | 'In progress'
  completed: boolean
}

const SAMPLE_TASKS: SampleTask[] = [
  {
    title: 'Finalize landing copy',
    status: 'Completed',
    completed: true,
  },
  {
    title: 'Invite QA members',
    status: 'Completed',
    completed: true,
  },
  {
    title: 'Review API responses',
    status: 'In progress',
    completed: false,
  },
]

export function AuthWorkspaceGraphic() {
  return (
    <div aria-hidden="true" className="relative w-full max-w-[400px] select-none py-1.5">
      {/* Subtle geometric circle arc behind top-right */}
      <svg
        viewBox="0 0 180 180"
        fill="none"
        className="pointer-events-none absolute -top-6 -right-5 h-[132px] w-[132px] lg:-top-7 lg:-right-6 lg:h-[152px] lg:w-[152px]"
      >
        <circle
          cx="90"
          cy="90"
          r="84"
          stroke="#95A5B6"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
      </svg>

      {/* Subtle overlapping geometric accent at bottom-left */}
      <div className="pointer-events-none absolute -bottom-2 -left-2 h-14 w-28 rounded-[12px] border border-[#CFDCE8] bg-[#E3EBF3]/85" />

      {/* Overlapping tilted steel-blue backing plate matching homepage preview */}
      <div className="pointer-events-none absolute inset-x-2 inset-y-0.5 rotate-[2.2deg] rounded-[16px] bg-[#C2D0DD]/85 shadow-[0_12px_26px_-14px_rgba(30,48,68,0.18)]" />

      {/* Sample project card */}
      <div className="relative rounded-[14px] border border-white/95 bg-white p-3.5 shadow-[0_16px_36px_-14px_rgba(20,33,48,0.14),0_2px_10px_-4px_rgba(20,33,48,0.06)] ring-1 ring-[#DCE4ED] lg:p-4.5">
        {/* Project card header */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F6] text-[#4A6B82]">
              <FolderIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[#151C24] lg:text-[13.5px]">
                Website redesign
              </p>
              <p className="truncate text-[11px] text-[#64748B]">Active project · Product team</p>
            </div>
          </div>
          <span className="shrink-0 rounded-md bg-[#E9F0F6] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#3B5970]">
            67%
          </span>
        </div>

        {/* Project progress bar */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#526071]">Project progress</span>
            <span className="font-semibold tabular-nums text-[#475569]">2 of 3 done</span>
          </div>
          <div className="mt-1.5 h-[6px] w-full overflow-hidden rounded-full bg-[#E8EEF4]">
            <div className="h-full w-2/3 rounded-full bg-[#5E829D]" />
          </div>
        </div>

        {/* Sample task list */}
        <div className="mt-3.5 space-y-2 border-t border-[#EDF1F5] pt-3">
          {SAMPLE_TASKS.map((task) => (
            <div
              key={task.title}
              className="flex items-center justify-between gap-2.5 rounded-[9px] border border-[#EDF1F5] bg-[#F8FAFC] px-2.5 py-2"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {task.completed ? (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4A6B82] text-white">
                    <CheckIcon className="h-2.5 w-2.5" />
                  </span>
                ) : (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#4A6B82] bg-[#E9F0F6]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4A6B82]" />
                  </span>
                )}
                <span
                  className={`truncate text-[12px] lg:text-[12.5px] ${
                    task.completed
                      ? 'font-medium text-[#526071]'
                      : 'font-semibold text-[#161D26]'
                  }`}
                >
                  {task.title}
                </span>
              </div>

              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold lg:text-[10.5px] ${
                  task.completed
                    ? 'bg-[#EAF3EE] text-[#2F634D]'
                    : 'bg-[#E9F0F6] text-[#3B5970]'
                }`}
              >
                {task.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
