import { createFileRoute } from '@tanstack/react-router'
import { MailOpen } from 'lucide-react'
import { EDITOR_ERRORS } from '@/features/invitations/components/editor/editor-labels'
import { InvitationEditor } from '@/features/invitations/components/editor/invitation-editor'
import { getEditorStateFn } from '@/features/invitations/invitations.fn'
import { listMediaFn } from '@/features/media/media.fn'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'

export const Route = createFileRoute('/dashboard/editor')({
  loader: async () => {
    const [state, library] = await Promise.all([getEditorStateFn(), listMediaFn()])
    return { state, library: library.ok ? library.items : [] }
  },
  head: () => ({ meta: [{ title: 'Edit undangan · Temukala' }] }),
  component: EditorPage,
})

function EditorPage() {
  const { state, library } = Route.useLoaderData()
  if (!state.ok) {
    return (
      <EmptyState
        icon={MailOpen}
        title="Undangan belum tersedia"
        description={EDITOR_ERRORS[state.code]}
      />
    )
  }
  return (
    <div className="space-y-4">
      <PageHeader
        title="Edit undangan"
        description="Perubahan tersimpan otomatis. Tamu melihatnya setelah Anda menerbitkan."
      />
      <InvitationEditor key={state.invitationId} state={state} library={library} />
    </div>
  )
}
