import { createFileRoute } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { MediaLibrary } from '@/features/media/components/media-library'
import { listMediaFn } from '@/features/media/media.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/media')({
  loader: () => listMediaFn(),
  head: () => ({ meta: [{ title: 'Media · Temukala' }] }),
  component: MediaPage,
})

function MediaPage() {
  const library = Route.useLoaderData()
  return (
    <div className="space-y-6">
      <PageHeader title="Media" description="Foto dan musik untuk undangan Anda." />
      {library.ok ? (
        <MediaLibrary library={library} />
      ) : (
        <EmptyState
          icon={MailOpen}
          title="Undangan Anda belum tersedia"
          description="Media bisa diunggah setelah admin Temukala menyiapkan undangan Anda."
        />
      )}
    </div>
  )
}
