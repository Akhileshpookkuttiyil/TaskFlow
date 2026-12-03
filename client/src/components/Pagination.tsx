interface Props {
  page: number
  total: number
  limit: number
  itemLabel?: string
  itemPlural?: string
  onChange: (page: number) => void
}

export function Pagination({
  page,
  total,
  limit,
  itemLabel = 'item',
  itemPlural = `${itemLabel}s`,
  onChange,
}: Props) {
  const pages = Math.max(1, Math.ceil(total / limit))
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm">
      <span>{total} {total === 1 ? itemLabel : itemPlural} · Page {page} of {pages}</span>
      <div className="flex gap-2">
        <button type="button" className="project-button" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <button type="button" className="project-button" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </nav>
  )
}
