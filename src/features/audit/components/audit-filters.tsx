import { useId } from 'react'
import { SearchForm } from '@/shared/components/search-form'
import { Label } from '@/shared/ui/label'
import { NativeSelect } from '@/shared/ui/native-select'
import { AUDIT_ACTIONS, type AuditAction } from '../audit.schema'
import { ACTION_LABELS, isKnownAction } from './audit-labels'

export type AuditFilterValues = { q?: string; action?: AuditAction }

type AuditFiltersProps = AuditFilterValues & {
  /** A changed filter always starts again at page 1. */
  onChange: (filters: AuditFilterValues) => void
}

// Grouped by what the action is about, in the order the actions were defined.
const ACTION_GROUPS: { label: string; actions: AuditAction[] }[] = [
  {
    label: 'Customer & akun',
    actions: Object.values(AUDIT_ACTIONS).filter((action) => !action.startsWith('invitation.')),
  },
  {
    label: 'Undangan',
    actions: Object.values(AUDIT_ACTIONS).filter((action) => action.startsWith('invitation.')),
  },
]

export function AuditFilters({ q, action, onChange }: AuditFiltersProps) {
  const actionId = useId()
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {/* Keyed so the uncontrolled field shows the URL's query after navigation; the select is
          controlled and keeps its focus while the user moves through the options. */}
      <SearchForm
        key={q ?? ''}
        label="Cari audit log"
        placeholder="Cari nama, email, atau alamat undangan"
        defaultValue={q}
        onSearch={(query) => onChange({ q: query, action })}
      />
      <div className="w-full max-w-sm sm:w-60">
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
          {ACTION_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.actions.map((value) => (
                <option key={value} value={value}>
                  {ACTION_LABELS[value]}
                </option>
              ))}
            </optgroup>
          ))}
        </NativeSelect>
      </div>
    </div>
  )
}
