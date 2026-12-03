import { useId, useState } from 'react'
import { statuses, type ProjectFields } from '../lib/projects'

interface Props {
  initial?: ProjectFields
  pending: boolean
  onSave: (fields: ProjectFields) => void
  onCancel: () => void
}
export function ProjectForm({ initial, pending, onSave, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [status, setStatus] = useState(initial?.status ?? 'active')
  const nameId = useId()
  const descriptionId = useId()
  const statusId = useId()
  return (
    <form className="project-panel space-y-4" onSubmit={event => {
      event.preventDefault()
      const trimmedName = name.trim()
      if (!trimmedName) return
      onSave({ name: trimmedName, description: description.trim(), status })
    }}>
      <h2>{initial ? 'Edit project' : 'Create project'}</h2>
      <div>
        <label htmlFor={nameId}>Name</label>
        <input id={nameId} className="project-input" required pattern=".*\S.*" title="Enter a project name" disabled={pending} value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div>
        <label htmlFor={descriptionId}>Description</label>
        <textarea id={descriptionId} className="project-input" rows={3} disabled={pending} value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      <div>
        <label htmlFor={statusId}>Status</label>
        <select id={statusId} className="project-input" disabled={pending} value={status} onChange={e => setStatus(e.target.value as ProjectFields['status'])}>
          {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="project-primary">{pending ? 'Saving…' : initial ? 'Save changes' : 'Create project'}</button>
        <button type="button" disabled={pending} className="project-button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
