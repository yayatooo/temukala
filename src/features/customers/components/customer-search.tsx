import { useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useId } from 'react'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

/** Search by name, email or invitation address. The query lives in the URL (`?q=`). */
export function CustomerSearch({ search }: { search?: string }) {
  const navigate = useNavigate()
  const inputId = useId()
  return (
    <search className="block max-w-sm">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget).get('q')
          const q = typeof value === 'string' && value.trim() ? value.trim() : undefined
          void navigate({ to: '/admin/customers', search: { q } })
        }}
      >
        <Label htmlFor={inputId} className="sr-only">
          Cari customer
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
            defaultValue={search}
            placeholder="Cari nama, email, atau alamat undangan"
            className="pl-9"
          />
        </div>
      </form>
    </search>
  )
}
