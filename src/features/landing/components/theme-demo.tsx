import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { parseStoredContent } from '@/features/content/content.schema'
import sampleInvitation from '@/themes/fixtures/sample-invitation.json'
import sampleMedia from '@/themes/fixtures/sample-media.json'
import type { ThemeDefinition } from '@/themes/types'

// Parsing the fixture also proves it still matches the content contract.
const content = parseStoredContent(sampleInvitation)

/**
 * A theme with sample content, as a guest would see it on a personal link. RSVP and wishes
 * are shown as notes (nothing can be sent from a demo). `embed` drops the way back, for the
 * phone mockups on the landing page and catalog.
 */
export function ThemeDemo({ theme, embed }: { theme: ThemeDefinition; embed: boolean }) {
  return (
    <>
      <theme.Component
        content={content}
        media={{ ...sampleMedia, ...theme.demoMedia }}
        guest={{ displayName: 'Bapak/Ibu/Saudara/i' }}
        slots={{
          rsvp: (
            <DemoNote>
              Di undangan asli, tamu mengonfirmasi kehadiran di sini lewat tautan personalnya.
            </DemoNote>
          ),
          wishes: <DemoNote>Ucapan dan doa dari tamu tampil di sini.</DemoNote>,
        }}
      />
      {embed ? null : (
        // Above the theme's cover (z-50) so the way back is always there; top-left, where themes
        // have no controls (the open button and music sit low).
        <Link
          to="/themes"
          // Compact on phones (icon only) and slightly see-through, so it covers as little of the
          // cover as possible on short screens.
          className="fixed top-[max(1rem,env(safe-area-inset-top))] left-4 z-[60] inline-flex size-11 items-center justify-center gap-2 rounded-full bg-primary/90 text-sm font-medium text-primary-foreground shadow-lg backdrop-blur outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:w-auto sm:px-4"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Katalog tema</span>
        </Link>
      )}
    </>
  )
}

function DemoNote({ children }: { children: string }) {
  return (
    <p className="mx-auto max-w-sm rounded-2xl border border-dashed border-(--theme-muted) p-6 text-sm text-pretty text-(--theme-muted)">
      {children}
    </p>
  )
}
