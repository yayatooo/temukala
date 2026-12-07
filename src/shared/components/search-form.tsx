import { Search, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { SEARCH_QUERY_MAX_LENGTH } from '@/shared/constants'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

type SearchFormProps = {
  /** Accessible name of the field (visually hidden). */
  label: string
  placeholder: string
  /** The active query (from the URL). */
  query?: string
  /** Called with the trimmed text on Enter, or undefined to show everything again. */
  onSearch: (query: string | undefined) => void
}

/**
 * A search landmark with one text field: Enter searches, and while a query is active a clear
 * button shows everything again. The field is never remounted, so focus stays in it. (The
 * browser's own clear icon is hidden: it only empties the field without searching.)
 */
export function SearchForm({ label, placeholder, query, onSearch }: SearchFormProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(query ?? '')
  // Follow the URL when it changes from outside (e.g. back/forward): adjust state during
  // render instead of syncing in an effect.
  const [shownQuery, setShownQuery] = useState(query)
  if (query !== shownQuery) {
    setShownQuery(query)
    setText(query ?? '')
  }

  return (
    <search className="block w-full max-w-sm">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          onSearch(text.trim() || undefined)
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
            ref={inputRef}
            id={inputId}
            name="q"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={placeholder}
            maxLength={SEARCH_QUERY_MAX_LENGTH}
            className="pl-9 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-cancel-button]:[-webkit-appearance:none]"
          />
        </div>
        {query ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label="Hapus pencarian"
            onClick={() => {
              setText('')
              // The button disappears once the search is cleared; keep focus in the field.
              inputRef.current?.focus()
              onSearch(undefined)
            }}
          >
            <X aria-hidden="true" />
          </Button>
        ) : null}
      </form>
    </search>
  )
}
