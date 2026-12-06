import { createFileRoute, Link } from '@tanstack/react-router'
import { SECTION_LABELS } from '@/features/content/content-display'
import { getAdminOverviewFn } from '@/features/customers/customers.fn'
import { DataTable, type DataTableColumn } from '@/shared/components/data-table'
import { PageHeader } from '@/shared/components/page-header'
import { Badge } from '@/shared/ui/badge'
import { themeRegistry } from '@/themes/registry'
import type { ThemeDefinition } from '@/themes/types'

// Read-only in the pilot: themes are implemented and registered by developers.
export const Route = createFileRoute('/admin/themes')({
  loader: async () => (await getAdminOverviewFn()).themeUsage,
  head: () => ({ meta: [{ title: 'Tema · Admin · Temukala' }] }),
  component: ThemesPage,
})

function ThemesPage() {
  const usage = Route.useLoaderData()
  const columns: DataTableColumn<ThemeDefinition>[] = [
    {
      id: 'theme',
      header: 'Tema',
      cell: (theme) => (
        <div>
          <p className="font-medium text-foreground">{theme.name}</p>
          <p className="text-xs text-muted-foreground">{theme.description}</p>
        </div>
      ),
    },
    {
      id: 'sections',
      header: 'Bagian yang didukung',
      cell: (theme) => (
        <div className="flex flex-wrap gap-1">
          {theme.supportedSections.map((section) => (
            <Badge key={section} variant="muted">
              {SECTION_LABELS[section]}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      id: 'usage',
      header: 'Dipakai',
      align: 'right',
      cell: (theme) => `${usage[theme.id] ?? 0} undangan`,
    },
    {
      id: 'preview',
      header: 'Pratinjau',
      cell: (theme) => (
        <Link
          to="/review/theme/$themeId"
          params={{ themeId: theme.id }}
          target="_blank"
          rel="noreferrer"
          className="text-sm underline-offset-4 hover:underline"
        >
          Lihat contoh
          <span className="sr-only"> (buka di tab baru)</span>
        </Link>
      ),
    },
  ]
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tema"
        description="Tema yang tersedia untuk customer. Tema baru ditambahkan oleh developer."
      />
      <DataTable
        columns={columns}
        rows={[...themeRegistry]}
        getRowId={(theme) => theme.id}
        caption="Daftar tema"
      />
    </div>
  )
}
