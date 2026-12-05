import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { lockBodyScroll } from '../lib/scrollLock'

interface ModalDialogProps {
  title: string
  subtitle: string
  icon: ReactNode
  maxWidthClassName: string
  busy?: boolean
  initialFocusRef?: RefObject<HTMLElement | null>
  fallbackFocusRef?: RefObject<HTMLElement | null>
  onClose: () => void
  children: ReactNode
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(', ')

const FORM_CONTROL_SELECTOR =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

function isElementFocusable(element: HTMLElement | null): element is HTMLElement {
  return Boolean(
    element &&
      !element.hasAttribute('disabled') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      element.offsetParent !== null,
  )
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    isElementFocusable,
  )
}

export function ModalDialog({
  title,
  subtitle,
  icon,
  maxWidthClassName,
  busy = false,
  initialFocusRef,
  fallbackFocusRef,
  onClose,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const mouseDownOnBackdropRef = useRef(false)
  const busyRef = useRef(busy)
  const onCloseRef = useRef(onClose)
  const initialFocusRefRef = useRef(initialFocusRef)
  const fallbackFocusRefRef = useRef(fallbackFocusRef)

  const titleId = useId()
  const subtitleId = useId()

  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    initialFocusRefRef.current = initialFocusRef
  }, [initialFocusRef])

  useEffect(() => {
    fallbackFocusRefRef.current = fallbackFocusRef
  }, [fallbackFocusRef])

  // Lock background scroll before paint without causing horizontal or vertical shift.
  useLayoutEffect(() => lockBodyScroll(), [])

  // Manage initial focus, focus trap, Escape dismissal, and focus restoration on close.
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const focusTimer = window.requestAnimationFrame(() => {
      const target = initialFocusRefRef.current?.current ?? null
      if (isElementFocusable(target)) {
        target.focus({ preventScroll: true })
        return
      }
      const container = dialogRef.current
      if (!container) {
        return
      }
      const firstField = container.querySelector<HTMLElement>(FORM_CONTROL_SELECTOR)
      if (isElementFocusable(firstField)) {
        firstField.focus({ preventScroll: true })
        return
      }
      const firstFocusable = getFocusableElements(container)[0]
      if (firstFocusable) {
        firstFocusable.focus({ preventScroll: true })
      } else {
        container.focus({ preventScroll: true })
      }
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (!busyRef.current) {
          onCloseRef.current()
        }
        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const container = dialogRef.current
      if (!container) {
        return
      }

      const focusable = getFocusableElements(container)
      if (focusable.length === 0) {
        event.preventDefault()
        container.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const activeElement = document.activeElement

      if (event.shiftKey) {
        if (activeElement === first || !container.contains(activeElement)) {
          event.preventDefault()
          last.focus()
        }
      } else if (activeElement === last || !container.contains(activeElement)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)

    return () => {
      window.cancelAnimationFrame(focusTimer)
      document.removeEventListener('keydown', handleKeyDown, true)

      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true })
      } else {
        const fallback = fallbackFocusRefRef.current?.current ?? null
        if (fallback && fallback.isConnected) {
          fallback.focus({ preventScroll: true })
        }
      }
    }
  }, [])

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    mouseDownOnBackdropRef.current = event.target === event.currentTarget
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    const clickedBackdrop =
      mouseDownOnBackdropRef.current && event.target === event.currentTarget
    mouseDownOnBackdropRef.current = false
    if (clickedBackdrop && !busy) {
      onClose()
    }
  }

  return createPortal(
    <div
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-900/35 p-4 sm:p-6"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        tabIndex={-1}
        className={`relative flex max-h-[calc(100dvh-2rem)] w-full ${maxWidthClassName} flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.12),0_4px_12px_rgba(15,23,42,0.06)] focus:outline-none sm:max-h-[calc(100dvh-3rem)]`}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700"
            >
              {icon}
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="break-words text-[17px] font-semibold leading-snug tracking-tight text-slate-900 sm:text-lg"
              >
                {title}
              </h2>
              <p id={subtitleId} className="mt-0.5 break-words text-sm text-slate-500">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close dialog"
            disabled={busy}
            onClick={onClose}
            className="-mr-1.5 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>,
    document.body,
  )
}
