import React from 'react'

export interface Column<T> {
  header: string
  accessor: (row: T) => React.ReactNode
  align?: 'left' | 'right' | 'center'
  className?: string
}

interface TableProps<T> {
  columns: Column<T>[]
  data: T[]
  keyExtractor: (row: T) => string
  emptyMessage?: string
  onRowClick?: (row: T) => void
}

const alignClasses: Record<'left' | 'right' | 'center', string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center'
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  emptyMessage = 'Aucune donnée',
  onRowClick
}: TableProps<T>): React.ReactElement {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b bg-gray-50 text-gray-600">
          {columns.map((col, i) => (
            <th
              key={i}
              className={`px-3 py-2 font-semibold ${alignClasses[col.align ?? 'left']} ${col.className ?? ''}`}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.length === 0 && (
          <tr>
            <td colSpan={columns.length} className="px-3 py-6 text-center text-gray-400">
              {emptyMessage}
            </td>
          </tr>
        )}
        {data.map((row) => (
          <tr
            key={keyExtractor(row)}
            className={`border-b last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}`}
            onClick={() => onRowClick?.(row)}
          >
            {columns.map((col, i) => (
              <td key={i} className={`px-3 py-2 ${alignClasses[col.align ?? 'left']} ${col.className ?? ''}`}>
                {col.accessor(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
