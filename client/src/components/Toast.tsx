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
        <div className={`fixed bottom-5 right-5 z-50 flex max-w-[90vw] gap-4 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${toast.kind === 'error' ? 'bg-red-800' : 'bg-teal-800'}`}>
          <span role={toast.kind === 'error' ? 'alert' : 'status'}>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </ToastContext.Provider>
  )
}
