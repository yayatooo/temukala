import { useId } from 'react'
import { SearchForm } from '@/shared/components/search-form'
import { Label } from '@/shared/ui/label'
import { NativeSelect } from '@/shared/ui/native-select'
import type { AuditAction } from '../audit.schema'
import { ACTION_LABELS, isKnownAction } from './audit-labels'

export type AuditFilterValues = { q?: string; action?: AuditAction }

type AuditFiltersProps = AuditFilterValues & {
  /** A changed filter always starts again at page 1. */
  onChange: (filters: AuditFilterValues) => void
}

const ACTION_OPTIONS = Object.entries(ACTION_LABELS).sort(([, a], [, b]) =>
  a.localeCompare(b, 'id'),
)

export function AuditFilters({ q, action, onChange }: AuditFiltersProps) {
  const actionId = useId()
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <SearchForm
        label="Cari audit log"
        placeholder="Cari nama, email, atau alamat undangan"
        defaultValue={q}
        onSearch={(query) => onChange({ q: query, action })}
      />
      <div className="w-full sm:w-60">
        <Label htmlFor={actionId} className="sr-only">
          Jenis tindakan
        </Label>
        <NativeSelect
          id={actionId}
          value={action ?? ''}
          onChange={(event) => {
            const value = event.target.value
            onChange({ q, action: isKnownAction(value) ? value : undefined })
          }}
        >
          <option value="">Semua tindakan</option>
          {ACTION_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  )
}
