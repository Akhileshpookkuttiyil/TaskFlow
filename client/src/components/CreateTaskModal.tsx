import { useRef, type RefObject } from 'react'
import { ListPlus } from 'lucide-react'
import type { Project, ProjectDetail } from '../lib/projects'
import { OBJECT_ID_REGEX, type CreateTaskPayload } from '../lib/tasks'
import { ModalDialog } from './ModalDialog'
import { TaskForm } from './TaskForm'

interface BaseCreateTaskModalProps {
  pending: boolean
  serverError?: unknown
  fallbackFocusRef?: RefObject<HTMLElement | null>
  onSubmit: (payload: CreateTaskPayload) => void
  onClose: () => void
}

interface CreateTaskFromTasksProps extends BaseCreateTaskModalProps {
  projects: Project[]
  projectsLoading?: boolean
  projectsError?: string | null
  onRetryProjects?: () => void
  defaultProjectId?: string
  lockedProject?: undefined
}

interface CreateTaskFromProjectProps extends BaseCreateTaskModalProps {
  lockedProject: ProjectDetail
  projects?: undefined
  projectsLoading?: undefined
  projectsError?: undefined
  onRetryProjects?: undefined
  defaultProjectId?: undefined
}

export type CreateTaskModalProps = CreateTaskFromTasksProps | CreateTaskFromProjectProps

export function CreateTaskModal(props: CreateTaskModalProps) {
  const { pending, serverError, fallbackFocusRef, onSubmit, onClose } = props
  const projectSelectRef = useRef<HTMLSelectElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)

  const hasInitialProject = Boolean(
    props.lockedProject ||
      (props.defaultProjectId && OBJECT_ID_REGEX.test(props.defaultProjectId)),
  )

  return (
    <ModalDialog
      title="Create task"
      subtitle="Add a task to one of your projects."
      icon={<ListPlus className="h-5 w-5" strokeWidth={1.75} />}
      maxWidthClassName="max-w-[640px]"
      busy={pending}
      initialFocusRef={hasInitialProject ? titleInputRef : projectSelectRef}
      fallbackFocusRef={fallbackFocusRef}
      onClose={onClose}
    >
      {props.lockedProject ? (
        <TaskForm
          mode="create"
          lockedProject={props.lockedProject}
          pending={pending}
          serverError={serverError}
          titleInputRef={titleInputRef}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      ) : (
        <TaskForm
          mode="create"
          projects={props.projects}
          projectsLoading={props.projectsLoading}
          projectsError={props.projectsError}
          onRetryProjects={props.onRetryProjects}
          defaultProjectId={props.defaultProjectId}
          pending={pending}
          serverError={serverError}
          projectSelectRef={projectSelectRef}
          titleInputRef={titleInputRef}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      )}
    </ModalDialog>
  )
}
