import { useNavigate } from '@tanstack/react-router'
import { SearchForm } from '@/shared/components/search-form'

/** Search by name, email or invitation address. The query lives in the URL (`?q=`). */
export function CustomerSearch({ search }: { search?: string }) {
  const navigate = useNavigate()
  return (
    <SearchForm
      label="Cari customer"
      placeholder="Cari nama, email, atau alamat undangan"
      defaultValue={search}
      onSearch={(q) => void navigate({ to: '/admin/customers', search: { q } })}
    />
  )
}
