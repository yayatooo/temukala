import { Search } from 'lucide-react'
import { useId } from 'react'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

type SearchFormProps = {
  /** Accessible name of the field (visually hidden). */
  label: string
  placeholder: string
  defaultValue?: string
  /** Called on submit with the trimmed text, or undefined when it is empty. */
  onSearch: (query: string | undefined) => void
}

/**
 * A search landmark with one text field: submits on Enter, and clearing the field shows
 * everything again. Lists keep the query in the URL.
 */
export function SearchForm({ label, placeholder, defaultValue, onSearch }: SearchFormProps) {
  const inputId = useId()
  return (
    <search className="block w-full max-w-sm">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget).get('q')
          onSearch(typeof value === 'string' && value.trim() ? value.trim() : undefined)
        }}
      >
        <Label htmlFor={inputId} className="sr-only">
          {label}
        </Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={inputId}
            name="q"
            type="search"
            defaultValue={defaultValue}
            placeholder={placeholder}
            className="pl-9"
            onInput={(event) => {
              // The field's own clear (✕) button empties it: show everything again.
              if (event.currentTarget.value === '' && defaultValue) onSearch(undefined)
            }}
          />
        </div>
        <button type="submit" className="sr-only">
          Cari
        </button>
      </form>
    </search>
  )
}
