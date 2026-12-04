interface IconProps {
  className?: string
}

export function TaskFlowMark({
  className = 'h-[20px] w-[24px]',
  inverted = false,
}: {
  className?: string
  inverted?: boolean
}) {
  return (
    <svg viewBox="0 0 24 20" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M2 18.5 8.8 1.5h3.8L5.8 18.5H2Z"
        fill={inverted ? '#F1F5F9' : '#3D5A70'}
      />
      <path
        d="M9.8 18.5 16.6 1.5h3.8L13.6 18.5H9.8Z"
        fill={inverted ? '#A9BFCF' : '#5E7F99'}
      />
    </svg>
  )
}

export function FolderIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M3.5 6.75A2.25 2.25 0 0 1 5.75 4.5h3.88c.6 0 1.17.27 1.54.74l.9 1.12c.25.31.63.49 1.03.49h5.15a2.25 2.25 0 0 1 2.25 2.25v8.15a2.25 2.25 0 0 1-2.25 2.25h-12.5a2.25 2.25 0 0 1-2.25-2.25v-10.5Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CheckCircleIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M8.5 12.25 10.9 14.6l4.7-4.95"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function UsersIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="12" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M6.75 18.25c.7-2.45 2.75-4 5.25-4s4.55 1.55 5.25 4"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <circle cx="6" cy="10.25" r="2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M3.25 17.5c.35-1.5 1.45-2.55 2.95-2.85"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="18" cy="10.25" r="2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M20.75 17.5c-.35-1.5-1.45-2.55-2.95-2.85"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function LayoutGridIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
    </svg>
  )
}

export function UserCircleIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="12" cy="9.5" r="2.75" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M6.75 18.2c1.15-2 3-3.2 5.25-3.2s4.1 1.2 5.25 3.2"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function CalendarIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.25" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M8 3.25V6.5M16 3.25V6.5M3.5 9.75h17"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ChartBarIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M4 19.5h16M7.5 19.5v-5.5M12 19.5v-9.5M16.5 19.5v-13"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ArrowRightIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M5 12h14m0 0-5.5-5.5M19 12l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CheckIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M5 12.75 9.5 17.25 19 7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function MenuIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function CloseIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M6 6l12 12M18 6 6 18"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}
