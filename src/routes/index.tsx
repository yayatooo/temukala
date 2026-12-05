import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: LandingPage })

// Placeholder landing page. Real landing/theme catalog is a later task (PRD milestone 05).
function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 px-6">
      <h1 className="text-4xl font-semibold tracking-tight">Temukala</h1>
      <p className="text-muted-foreground">Undangan pernikahan digital. Segera hadir.</p>
    </main>
  )
}
