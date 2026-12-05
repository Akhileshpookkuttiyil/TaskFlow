import { useRef, type RefObject } from 'react'
import { ClipboardPenLine } from 'lucide-react'
import type { ProjectDetail } from '../lib/projects'
import type { Task, UpdateTaskPayload } from '../lib/tasks'
import { ModalDialog } from './ModalDialog'
import { TaskForm } from './TaskForm'

interface EditTaskModalProps {
  task: Task
  project: ProjectDetail
  pending: boolean
  serverError?: unknown
  assigneesLoading?: boolean
  assigneesError?: string | null
  onRetryAssignees?: () => void
  fallbackFocusRef?: RefObject<HTMLElement | null>
  onSubmit: (payload: UpdateTaskPayload) => void
  onClose: () => void
}

export function EditTaskModal({
  task,
  project,
  pending,
  serverError,
  assigneesLoading,
  assigneesError,
  onRetryAssignees,
  fallbackFocusRef,
  onSubmit,
  onClose,
}: EditTaskModalProps) {
  const titleInputRef = useRef<HTMLInputElement>(null)

  return (
    <ModalDialog
      title="Edit task"
      subtitle="Update task details and assignment."
      icon={<ClipboardPenLine className="h-5 w-5" strokeWidth={1.75} />}
      maxWidthClassName="max-w-[640px]"
      busy={pending}
      initialFocusRef={titleInputRef}
      fallbackFocusRef={fallbackFocusRef}
      onClose={onClose}
    >
      <TaskForm
        key={task._id}
        mode="edit"
        lockedProject={project}
        initialTask={task}
        pending={pending}
        serverError={serverError}
        assigneesLoading={assigneesLoading}
        assigneesError={assigneesError}
        onRetryAssignees={onRetryAssignees}
        titleInputRef={titleInputRef}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </ModalDialog>
  )
}
