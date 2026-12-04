import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

type Kind = 'success' | 'error'
const ToastContext = createContext<(kind: Kind, message: string) => void>(() => {})
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ kind: Kind; message: string } | null>(null)
  const notify = useCallback((kind: Kind, message: string) => {
    setToast({ kind, message })
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 6500)
    return () => window.clearTimeout(timer)
  }, [toast])
  return (
    <ToastContext.Provider value={notify}>
      {children}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex max-w-[calc(100vw-2.5rem)] items-start gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${
            toast.kind === 'error' ? 'bg-red-800' : 'bg-teal-800'
          }`}
        >
          <span
            role={toast.kind === 'error' ? 'alert' : 'status'}
            className="min-w-0 break-words [overflow-wrap:anywhere]"
          >
            {toast.message}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="-mr-1 -mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-base leading-none text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            ×
          </button>
        </div>
      )}
    </ToastContext.Provider>
  )
}
