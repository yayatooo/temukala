import { createFileRoute } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { WishModeration } from '@/features/wishes/components/wish-moderation'
import { listOwnWishesFn } from '@/features/wishes/wishes.fn'
import { wishListSearchSchema } from '@/features/wishes/wishes.schema'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/wishes')({
  validateSearch: wishListSearchSchema,
  // At most 1,000 wishes per invitation: filtered in the browser, no refetch per view.
  loader: () => listOwnWishesFn(),
  head: () => ({ meta: [{ title: 'Ucapan · Temukala' }] }),
  component: WishesPage,
})

function WishesPage() {
  const result = Route.useLoaderData()
  const search = Route.useSearch()
  return (
    <div className="space-y-6">
      <PageHeader
        title="Ucapan"
        description="Ucapan dan doa dari tamu langsung tampil di undangan. Sembunyikan yang tidak Anda inginkan."
      />
      {result.ok ? (
        <WishModeration data={result} search={search} />
      ) : (
        <EmptyState
          icon={MailOpen}
          title="Undangan Anda belum tersedia"
          description="Ucapan bisa dilihat setelah admin Temukala menyiapkan undangan Anda."
        />
      )}
    </div>
  )
}
