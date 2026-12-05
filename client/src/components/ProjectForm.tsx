import {
  useEffect,
  useId,
  useMemo,
  useState,
  type FormEvent,
  type RefObject,
} from 'react'
import { AlertCircle, ChevronDown } from 'lucide-react'
import { apiError, apiFieldErrors } from '../lib/api'
import { statuses, type ProjectFields, type Status } from '../lib/projects'

export interface ProjectFormProps {
  initial?: ProjectFields
  pending: boolean
  serverError?: unknown
  submitLabel: string
  pendingLabel: string
  statusHelperText?: string
  nameInputRef?: RefObject<HTMLInputElement | null>
  onSubmit: (fields: ProjectFields) => void
  onCancel: () => void
}

interface FormErrors {
  name?: string
  description?: string
  status?: string
}

type ErrorField = keyof FormErrors

const STATUS_OPTIONS = Object.entries(statuses) as Array<[Status, string]>

function isProjectStatus(value: string): value is Status {
  return value in statuses
}

export function ProjectForm({
  initial,
  pending,
  serverError,
  submitLabel,
  pendingLabel,
  statusHelperText,
  nameInputRef,
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [status, setStatus] = useState<Status>(initial?.status ?? 'active')
  const [errors, setErrors] = useState<FormErrors>({})
  const [clearedServerFields, setClearedServerFields] = useState<Set<ErrorField>>(() => new Set())
  const [dismissedServerError, setDismissedServerError] = useState(false)

  const nameId = useId()
  const descriptionId = useId()
  const statusId = useId()

  useEffect(() => {
    setClearedServerFields(new Set())
    setDismissedServerError(false)
  }, [serverError])

  const serverFieldErrors = useMemo(() => apiFieldErrors(serverError), [serverError])

  const getFieldError = (field: ErrorField): string | undefined => {
    if (errors[field]) {
      return errors[field]
    }
    if (!clearedServerFields.has(field) && serverFieldErrors[field]) {
      return serverFieldErrors[field]
    }
    return undefined
  }

  const clearFieldError = (field: ErrorField) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    setClearedServerFields((prev) => {
      if (prev.has(field)) return prev
      const next = new Set(prev)
      next.add(field)
      return next
    })
  }

  const nameError = getFieldError('name')
  const descriptionError = getFieldError('description')
  const statusError = getFieldError('status')

  const hasMappedServerFieldError = Boolean(
    serverFieldErrors.name || serverFieldErrors.description || serverFieldErrors.status,
  )
  const generalServerError =
    serverError && !dismissedServerError && !hasMappedServerFieldError
      ? apiError(serverError)
      : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) {
      return
    }

    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    const nextErrors: FormErrors = {}

    if (!trimmedName) {
      nextErrors.name = 'Project name is required.'
    }

    if (!isProjectStatus(status)) {
      nextErrors.status = 'Select a valid status.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setDismissedServerError(true)
      if (nextErrors.name) {
        nameInputRef?.current?.focus()
      }
      return
    }

    onSubmit({
      name: trimmedName,
      description: trimmedDescription,
      status,
    })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-5 sm:px-6">
        <div>
          <label htmlFor={nameId} className="mb-1.5 block text-sm font-medium text-slate-700">
            Project name{' '}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </label>
          <input
            ref={nameInputRef}
            id={nameId}
            name="name"
            type="text"
            required
            autoComplete="off"
            placeholder="Enter project name"
            disabled={pending}
            value={name}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? `${nameId}-error` : undefined}
            onChange={(event) => {
              setName(event.target.value)
              clearFieldError('name')
            }}
            className={`block h-10 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              nameError
                ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
            }`}
          />
          {nameError && (
            <p id={`${nameId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
              {nameError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={descriptionId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Description (optional)
          </label>
          <textarea
            id={descriptionId}
            name="description"
            rows={3}
            placeholder="Briefly describe the project"
            disabled={pending}
            value={description}
            aria-invalid={Boolean(descriptionError)}
            aria-describedby={descriptionError ? `${descriptionId}-error` : undefined}
            onChange={(event) => {
              setDescription(event.target.value)
              clearFieldError('description')
            }}
            className={`block min-h-[88px] w-full resize-y rounded-lg border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              descriptionError
                ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
            }`}
          />
          {descriptionError && (
            <p id={`${descriptionId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
              {descriptionError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={statusId} className="mb-1.5 block text-sm font-medium text-slate-700">
            Status
          </label>
          <div className="relative">
            <select
              id={statusId}
              name="status"
              disabled={pending}
              value={status}
              aria-invalid={Boolean(statusError)}
              aria-describedby={statusError ? `${statusId}-error` : undefined}
              onChange={(event) => {
                const nextStatus = event.target.value
                if (isProjectStatus(nextStatus)) {
                  setStatus(nextStatus)
                  clearFieldError('status')
                }
              }}
              className={`block h-10 w-full appearance-none rounded-lg border bg-white pl-3.5 pr-9 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                statusError
                  ? 'border-red-300 focus:border-red-600 focus:ring-red-600/15'
                  : 'border-slate-300/90 hover:border-slate-400/80 focus:border-teal-700 focus:ring-teal-700/15'
              }`}
            >
              {STATUS_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              strokeWidth={1.75}
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
          </div>
          {statusError && (
            <p id={`${statusId}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
              {statusError}
            </p>
          )}
          {statusHelperText && (
            <p className="mt-2.5 text-xs text-slate-500">{statusHelperText}</p>
          )}
        </div>

        {generalServerError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle
              aria-hidden="true"
              strokeWidth={1.75}
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            />
            <span className="min-w-0 break-words">{generalServerError}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/80 px-5 py-4 sm:px-6">
        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300/90 bg-white px-4 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-800 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}
