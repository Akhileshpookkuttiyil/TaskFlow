import { useRef, type RefObject } from 'react'
import { FolderPlus } from 'lucide-react'
import type { ProjectFields } from '../lib/projects'
import { ModalDialog } from './ModalDialog'
import { ProjectForm } from './ProjectForm'

interface CreateProjectModalProps {
  pending: boolean
  serverError?: unknown
  fallbackFocusRef?: RefObject<HTMLElement | null>
  onSubmit: (fields: ProjectFields) => void
  onClose: () => void
}

export function CreateProjectModal({
  pending,
  serverError,
  fallbackFocusRef,
  onSubmit,
  onClose,
}: CreateProjectModalProps) {
  const nameInputRef = useRef<HTMLInputElement>(null)

  return (
    <ModalDialog
      title="Create project"
      subtitle="Set up a new project to organize your tasks."
      icon={<FolderPlus className="h-5 w-5" strokeWidth={1.75} />}
      maxWidthClassName="max-w-[520px]"
      busy={pending}
      initialFocusRef={nameInputRef}
      fallbackFocusRef={fallbackFocusRef}
      onClose={onClose}
    >
      <ProjectForm
        pending={pending}
        serverError={serverError}
        submitLabel="Create project"
        pendingLabel="Creating..."
        statusHelperText="You can add team members after creating the project."
        nameInputRef={nameInputRef}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </ModalDialog>
  )
}
