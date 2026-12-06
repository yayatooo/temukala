import type { FormFieldControlProps } from '@/shared/components/form-field'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { todayInJakarta } from './customer-labels'

type AccessDateInputProps = {
  control: FormFieldControlProps
  value: string
  onChange: (value: string) => void
  onBlur: () => void
}

/** Last day of pilot access (WIB), with a one-tap "no end" (clearing a native date is awkward on iOS). */
export function AccessDateInput({ control, value, onChange, onBlur }: AccessDateInputProps) {
  return (
    <div className="flex gap-2">
      <Input
        {...control}
        type="date"
        min={todayInJakarta()}
        value={value}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button
        type="button"
        variant="ghost"
        className="shrink-0"
        aria-pressed={value === ''}
        onClick={() => onChange('')}
      >
        Tanpa batas
      </Button>
    </div>
  )
}
