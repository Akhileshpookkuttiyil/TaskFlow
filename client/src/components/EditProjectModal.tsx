import { useRef, type RefObject } from 'react'
import { FolderPen } from 'lucide-react'
import type { ProjectFields } from '../lib/projects'
import { ModalDialog } from './ModalDialog'
import { ProjectForm } from './ProjectForm'

interface EditProjectModalProps {
  project: ProjectFields
  pending: boolean
  serverError?: unknown
  fallbackFocusRef?: RefObject<HTMLElement | null>
  onSubmit: (fields: ProjectFields) => void
  onClose: () => void
}

export function EditProjectModal({
  project,
  pending,
  serverError,
  fallbackFocusRef,
  onSubmit,
  onClose,
}: EditProjectModalProps) {
  const nameInputRef = useRef<HTMLInputElement>(null)

  return (
    <ModalDialog
      title="Edit project"
      subtitle="Update your project details."
      icon={<FolderPen className="h-5 w-5" strokeWidth={1.75} />}
      maxWidthClassName="max-w-[520px]"
      busy={pending}
      initialFocusRef={nameInputRef}
      fallbackFocusRef={fallbackFocusRef}
      onClose={onClose}
    >
      <ProjectForm
        initial={{
          name: project.name,
          description: project.description,
          status: project.status,
        }}
        pending={pending}
        serverError={serverError}
        submitLabel="Save changes"
        pendingLabel="Saving..."
        nameInputRef={nameInputRef}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </ModalDialog>
  )
}
