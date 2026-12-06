import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { invitationContentSchema } from '@/features/content/content.schema'
import sampleInvitation from '@/themes/fixtures/sample-invitation.json'
import sampleMedia from '@/themes/fixtures/sample-media.json'
import { findTheme } from '@/themes/registry'

// TEMPORARY (M3): renders a theme from fixture content until real invitations exist (M4).
// `?to=Budi dan Keluarga` shows the personal-link cover. Remove with the review pages (M12).
export const Route = createFileRoute('/review/theme/$themeId')({
  validateSearch: z.object({ to: z.string().trim().max(80).optional() }),
  head: () => ({
    meta: [{ title: 'Pratinjau tema · Temukala' }, { name: 'robots', content: 'noindex' }],
  }),
  component: ThemePreview,
})

// Parsing the fixture also proves it still matches the content contract.
const content = invitationContentSchema.parse(sampleInvitation)

function ThemePreview() {
  const { themeId } = Route.useParams()
  const { to } = Route.useSearch()
  const theme = findTheme(themeId)
  if (!theme) return <p className="p-8">Tema tidak ditemukan.</p>

  return (
    <theme.Component
      content={content}
      media={sampleMedia}
      guest={to ? { displayName: to } : undefined}
      slots={{
        rsvp: <PreviewSlot>Formulir konfirmasi kehadiran tersedia di M9.</PreviewSlot>,
        wishes: <PreviewSlot>Ucapan dan doa tamu tersedia di M10.</PreviewSlot>,
      }}
    />
  )
}

function PreviewSlot({ children }: { children: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-(--theme-line) p-6 text-sm text-(--theme-muted)">
      {children}
    </p>
  )
}
