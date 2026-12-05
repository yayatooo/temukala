import { cn } from 'cn'
import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

export type DataTableColumn<Row> = {
  id: string
  header: string
  cell: (row: Row) => ReactNode
  /** Use "right" for numbers (also applies tabular-nums). */
  align?: 'left' | 'right'
  className?: string
}

type DataTableProps<Row> = {
  columns: DataTableColumn<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  /** Accessible description of the table; visually hidden. */
  caption: string
  /** Rendered instead of the table when there are no rows (usually an EmptyState). */
  empty?: ReactNode
}

/** Simple, non-virtualized table for small lists. No sorting/paging library on purpose. */
export function DataTable<Row>({ columns, rows, getRowId, caption, empty }: DataTableProps<Row>) {
  if (rows.length === 0 && empty) return empty

  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <Table scrollLabel={caption}>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead
                key={column.id}
                className={cn(
                  'h-11 px-4 text-xs font-medium text-muted-foreground',
                  column.align === 'right' && 'text-right',
                  column.className,
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={getRowId(row)}>
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  className={cn(
                    'h-12 px-4',
                    column.align === 'right' && 'text-right tabular-nums',
                    column.className,
                  )}
                >
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
