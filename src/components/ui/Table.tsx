import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface Column<T> {
  key: string
  header: ReactNode
  render: (row: T) => ReactNode
  className?: string
}

interface TableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  empty?: ReactNode
  caption?: string
}

export function Table<T>({ columns, rows, rowKey, empty, caption }: TableProps<T>) {
  if (!rows.length && empty) return <>{empty}</>
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn('border-b border-line px-4 py-3 text-left text-[11px] font-semibold tracking-[0.08em] text-muted uppercase', c.className)}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} className="transition-colors hover:bg-brand-50/50">
              {columns.map((c) => (
                <td key={c.key} className={cn('border-b border-line/70 px-4 py-3.5 align-middle', c.className)}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
