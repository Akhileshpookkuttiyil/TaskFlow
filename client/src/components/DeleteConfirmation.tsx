import { useEffect, useId, useRef } from 'react'

interface Props {
  name: string
  title?: string
  message?: string
  confirmLabel?: string
  pendingLabel?: string
  pending: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteConfirmation({
  name,
  title = 'Delete item?',
  message,
  confirmLabel = 'Delete',
  pendingLabel = 'Deleting…',
  pending,
  onCancel,
  onConfirm,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={headingId} onCancel={event => {
      event.preventDefault()
      if (!pending) onCancel()
    }} className="m-auto max-w-sm rounded-xl p-6 shadow-xl backdrop:bg-slate-900/50">
      <h2 id={headingId} className="text-lg font-semibold">{title}</h2>
      <p className="my-4 break-words">{message ?? `“${name}” will be permanently deleted.`}</p>
      <div className="flex justify-end gap-2">
        <button type="button" autoFocus className="project-button" disabled={pending} onClick={onCancel}>Cancel</button>
        <button type="button" className="project-danger" disabled={pending} onClick={onConfirm}>{pending ? pendingLabel : confirmLabel}</button>
      </div>
    </dialog>
  )
}
