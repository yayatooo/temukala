import { createFileRoute } from '@tanstack/react-router'
import { AppShellPreview } from '../-review/app-shell-preview'

// TEMPORARY: full-page AppShell preview for the P1 review (remove with the review page in M12).
export const Route = createFileRoute('/review/app-shell/$section')({
  component: AppShellPreviewRoute,
})

function AppShellPreviewRoute() {
  const { section } = Route.useParams()
  return <AppShellPreview section={section} />
}
