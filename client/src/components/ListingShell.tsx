import { useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { AlertCircle, Plus, Search, type LucideIcon } from 'lucide-react'

interface ListingPageHeaderProps {
  title: string
  description: string
  icon: LucideIcon
  actionLabel: string
  actionButtonRef?: RefObject<HTMLButtonElement | null>
  compactMode: boolean
  onAction: () => void
}

export function ListingPageHeader({
  title,
  description,
  icon: Icon,
  actionLabel,
  actionButtonRef,
  compactMode,
  onAction,
}: ListingPageHeaderProps) {
  return (
    <header className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700 ${compactMode ? 'h-9 w-9' : 'h-10 w-10'
            }`}
        >
          <Icon className={compactMode ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 space-y-0.5">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>

      <button
        ref={actionButtonRef}
        type="button"
        onClick={onAction}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:self-auto"
      >
        <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        <span>{actionLabel}</span>
      </button>
    </header>
  )
}

export interface StatusTabOption<T extends string> {
  value: T
  label: string
}

interface ListingStatusTabsProps<T extends string> {
  ariaLabel: string
  tabs: ReadonlyArray<StatusTabOption<T>>
  activeValue: T
  compactMode: boolean
  onChange: (value: T) => void
}

export function ListingStatusTabs<T extends string>({
  ariaLabel,
  tabs,
  activeValue,
  compactMode,
  onChange,
}: ListingStatusTabsProps<T>) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1
    }
    if (nextIndex === null) {
      return
    }
    event.preventDefault()
    tabRefs.current[nextIndex]?.focus()
    onChange(tabs[nextIndex].value)
  }

  return (
    <div
      className={`shrink-0 overflow-x-auto border-b border-slate-200/80 ${compactMode ? 'px-3.5 sm:px-4' : 'px-4 sm:px-5'
        }`}
    >
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex min-w-max items-center gap-3.5 sm:gap-6"
      >
        {tabs.map((tab, index) => {
          const isActive = activeValue === tab.value
          return (
            <button
              key={tab.value || 'all'}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(tab.value)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`relative shrink-0 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700 ${compactMode ? 'py-2.5' : 'py-3.5'
                } ${isActive
                  ? 'text-teal-800 after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-teal-700 after:content-[""]'
                  : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function ListingCountBadge({
  total,
  singular,
  plural = `${singular}s`,
}: {
  total: number
  singular: string
  plural?: string
}) {
  return (
    <span
      aria-live="polite"
      className="inline-flex items-center whitespace-nowrap rounded-md border border-teal-100 bg-teal-50/80 px-2.5 py-1 text-xs font-medium tabular-nums text-teal-800"
    >
      {total} {total === 1 ? singular : plural}
    </span>
  )
}

interface ListingLoadErrorProps {
  title: string
  message: string
  isFetching: boolean
  onRetry: () => void
}

export function ListingLoadError({
  title,
  message,
  isFetching,
  onRetry,
}: ListingLoadErrorProps) {
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-white p-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-start gap-2.5">
          <AlertCircle
            aria-hidden="true"
            strokeWidth={1.75}
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
          />
          <div className="min-w-0 space-y-0.5">
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <p className="break-words text-sm text-red-700">{message}</p>
          </div>
        </div>
        <button
          type="button"
          className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50"
          disabled={isFetching}
          onClick={onRetry}
        >
          {isFetching ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    </div>
  )
}

interface ListingRefreshErrorProps {
  prefix: string
  message: string
  isFetching: boolean
  onRetry: () => void
}

export function ListingRefreshError({
  prefix,
  message,
  isFetching,
  onRetry,
}: ListingRefreshErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/75 px-4 py-2.5 text-sm text-red-800"
    >
      <span className="flex min-w-0 items-center gap-2 break-words">
        <AlertCircle
          aria-hidden="true"
          strokeWidth={1.75}
          className="h-4 w-4 shrink-0 text-red-600"
        />
        <span>
          {prefix}: {message}
        </span>
      </span>
      <button
        type="button"
        className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
        disabled={isFetching}
        onClick={onRetry}
      >
        {isFetching ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  )
}

interface ListingEmptyStateProps {
  hasFilters: boolean
  compactMode: boolean
  emptyIcon: LucideIcon
  filteredTitle: string
  emptyTitle: string
  filteredDescription: string
  emptyDescription: string
  createLabel: string
  onClearFilters: () => void
  onCreate: () => void
}

export function ListingEmptyState({
  hasFilters,
  compactMode,
  emptyIcon: EmptyIcon,
  filteredTitle,
  emptyTitle,
  filteredDescription,
  emptyDescription,
  createLabel,
  onClearFilters,
  onCreate,
}: ListingEmptyStateProps) {
  return (
    <div
      className={`rounded-lg border border-slate-200/80 bg-white text-center ${compactMode ? 'px-5 py-9' : 'px-6 py-12'
        }`}
    >
      <span
        aria-hidden="true"
        className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl ${hasFilters
            ? 'bg-slate-100 text-slate-500'
            : 'border border-teal-100 bg-teal-50 text-teal-700'
          }`}
      >
        {hasFilters ? (
          <Search className="h-5 w-5" strokeWidth={1.75} />
        ) : (
          <EmptyIcon className="h-5 w-5" strokeWidth={1.75} />
        )}
      </span>
      <h2 className="mt-3.5 text-base font-semibold text-slate-900">
        {hasFilters ? filteredTitle : emptyTitle}
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        {hasFilters ? filteredDescription : emptyDescription}
      </p>
      <div className="mt-5 flex justify-center">
        {hasFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Clear filters
          </button>
        ) : (
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{createLabel}</span>
          </button>
        )}
      </div>
    </div>
  )
}

export function ListingSearchInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  containerClassName = 'relative w-full min-w-0 sm:min-w-[180px] sm:flex-1',
}: {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  containerClassName?: string
}) {
  return (
    <div className={containerClassName}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        strokeWidth={1.75}
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      />
      <input
        id={id}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="block h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
      />
    </div>
  )
}

export function ListingSurface({
  ariaLabel,
  children,
}: {
  ariaLabel: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={ariaLabel}
      className="flex min-h-0 flex-1 flex-col rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      {children}
    </section>
  )
}
