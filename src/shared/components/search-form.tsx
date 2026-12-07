import { Search, X } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

type SearchFormProps = {
  /** Accessible name of the field (visually hidden). */
  label: string
  placeholder: string
  /** The active query (from the URL). */
  defaultValue?: string
  /** Called with the trimmed text on Enter, or undefined to show everything again. */
  onSearch: (query: string | undefined) => void
}

/**
 * A search landmark with one text field: Enter searches, and while a query is active a clear
 * button shows everything again. (The browser's own clear icon is hidden: it only empties the
 * field without searching, and cannot be told apart from Backspace reliably.)
 */
export function SearchForm({ label, placeholder, defaultValue, onSearch }: SearchFormProps) {
  const inputId = useId()
  return (
    <search className="block w-full max-w-sm">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget).get('q')
          onSearch(typeof value === 'string' && value.trim() ? value.trim() : undefined)
        }}
      >
        <Label htmlFor={inputId} className="sr-only">
          {label}
        </Label>
        <div className="relative min-w-0 flex-1">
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
            className="pl-9 [&::-webkit-search-cancel-button]:appearance-none"
          />
        </div>
        {defaultValue ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label="Hapus pencarian"
            onClick={() => onSearch(undefined)}
          >
            <X aria-hidden="true" />
          </Button>
        ) : null}
      </form>
    </search>
  )
}
