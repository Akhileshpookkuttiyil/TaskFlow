export function TaskFlowMark({ className = 'h-[18px] w-[22px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M2 18.5 8.8 1.5h3.8L5.8 18.5H2Z" fill="#115E59" />
      <path d="M9.8 18.5 16.6 1.5h3.8L13.6 18.5H9.8Z" fill="#0D9488" />
    </svg>
  )
}
