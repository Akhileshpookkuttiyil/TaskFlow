interface Props {
  page: number
  total: number
  limit: number
  itemLabel?: string
  itemPlural?: string
  bordered?: boolean
  onChange: (page: number) => void
}

function getPageItems(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const items: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(totalPages - 1, current + 1)

  if (start > 2) {
    items.push('ellipsis')
  }

  for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
    items.push(pageNumber)
  }

  if (end < totalPages - 1) {
    items.push('ellipsis')
  }

  items.push(totalPages)
  return items
}

export function Pagination({
  page,
  total,
  limit,
  itemLabel = 'item',
  itemPlural = `${itemLabel}s`,
  bordered = true,
  onChange,
}: Props) {
  const safeLimit = Math.max(1, limit)
  const pages = Math.max(1, Math.ceil(total / safeLimit))
  const safePage = Math.min(Math.max(1, page), pages)
  const label = total === 1 ? itemLabel : itemPlural
  const start = total === 0 ? 0 : (safePage - 1) * safeLimit + 1
  const end = Math.min(safePage * safeLimit, total)
  const summary =
    pages <= 1
      ? `Showing ${total} ${label}`
      : `Showing ${start}–${end} of ${total} ${label}`
  const pageItems = getPageItems(safePage, pages)

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 text-sm ${
        bordered ? 'border-t border-slate-200 pt-4' : 'pt-1'
      }`}
    >
      <p className="tabular-nums text-slate-600">{summary}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:bg-white"
          disabled={safePage <= 1}
          onClick={() => onChange(Math.max(1, safePage - 1))}
        >
          Previous
        </button>

        <div className="flex flex-wrap items-center gap-1">
          {pageItems.map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="inline-flex h-9 min-w-7 items-center justify-center px-1 text-slate-400"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === safePage ? 'page' : undefined}
                onClick={() => {
                  if (item !== safePage) onChange(item)
                }}
                className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  item === safePage
                    ? 'bg-teal-800 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:bg-white"
          disabled={safePage >= pages}
          onClick={() => onChange(Math.min(pages, safePage + 1))}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
