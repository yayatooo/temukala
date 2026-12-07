import { useRouter } from '@tanstack/react-router'
import { AlertTriangle, CircleCheck, Eye, Loader2, RefreshCw, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { type InvitationContent, publishableContentSchema } from '@/features/content/content.schema'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { publishInvitationFn } from '../../invitations.fn'
import { CUSTOMER_INVITATION_STATE } from '../invitation-state-labels'
import {
  describeIssuePath,
  EDITOR_ERRORS,
  type EditorState,
  sectionAnchor,
  UNEXPECTED_ERROR,
} from './editor-labels'
import type { SaveStatus } from './use-draft-autosave'

const SAVE_STATUS_TEXT: Record<SaveStatus['kind'], string> = {
  saved: 'Tersimpan',
  saving: 'Menyimpan…',
  invalid: 'Belum tersimpan: periksa isian yang ditandai',
  conflict: 'Ada perubahan dari perangkat lain',
  error: 'Belum tersimpan',
}

type PublishBarProps = {
  state: EditorState
  values: InvitationContent
  saveStatus: SaveStatus
  /** Draft or theme differs from what guests see. */
  hasUnpublishedChanges: boolean
  onPublished: () => void
}

/** Opens a collapsed section so the link to it lands on visible fields. */
function openSection(section: string) {
  const element = document.getElementById(sectionAnchor(section))
  if (element instanceof HTMLDetailsElement) element.open = true
}

/** Sticky bar: save status, preview, publish, and what is still missing before publishing. */
export function PublishBar({
  state,
  values,
  saveStatus,
  hasUnpublishedChanges,
  onPublished,
}: PublishBarProps) {
  const router = useRouter()
  const [publishing, setPublishing] = useState(false)
  const [showIssues, setShowIssues] = useState(false)
  const check = publishableContentSchema.safeParse(values)
  const issues = check.success ? [] : check.error.issues
  const live = state.state === 'live'
  const canPublish = saveStatus.kind === 'saved' && !publishing
  const stateLabel = CUSTOMER_INVITATION_STATE[state.state]

  async function publish() {
    if (!canPublish) return
    if (issues.length > 0) {
      setShowIssues(true)
      return
    }
    setPublishing(true)
    try {
      const result = await publishInvitationFn({ data: { invitationId: state.invitationId } })
      if (!result.ok) {
        if (result.code === 'not_publishable') setShowIssues(true)
        toast.error(EDITOR_ERRORS[result.code])
        return
      }
      onPublished()
      await router.invalidate()
      toast.success(live ? 'Perubahan berhasil diterbitkan.' : 'Undangan berhasil diterbitkan.')
    } catch {
      toast.error(UNEXPECTED_ERROR)
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="sticky top-0 z-10 -mx-4 space-y-3 border-b bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={stateLabel.tone}>{stateLabel.label}</Badge>
        <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {saveStatus.kind === 'saving' ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : saveStatus.kind === 'saved' ? (
            <CircleCheck className="size-3.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-3.5 text-destructive" aria-hidden="true" />
          )}
          {saveStatus.kind === 'error' ? saveStatus.message : SAVE_STATUS_TEXT[saveStatus.kind]}
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/preview" target="_blank" rel="noreferrer">
              <Eye aria-hidden="true" />
              Pratinjau
              <span className="sr-only">(buka di tab baru)</span>
            </a>
          </Button>
          {live && !hasUnpublishedChanges ? (
            <Button size="sm" variant="secondary" disabled>
              <CircleCheck aria-hidden="true" />
              Sudah terbit
            </Button>
          ) : (
            <Button size="sm" onClick={publish} aria-disabled={!canPublish}>
              {publishing ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Send aria-hidden="true" />
              )}
              {live || state.everPublished ? 'Terbitkan perubahan' : 'Terbitkan'}
            </Button>
          )}
        </div>
      </div>
      {saveStatus.kind === 'conflict' ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg bg-destructive/10 p-3 text-sm"
        >
          <span>
            Undangan diubah dari perangkat lain. Muat ulang untuk melihat versi terbaru; perubahan
            terakhir Anda di halaman ini belum tersimpan.
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            <RefreshCw aria-hidden="true" />
            Muat ulang
          </Button>
        </div>
      ) : null}
      {showIssues && issues.length > 0 ? (
        <div role="alert" className="space-y-2 rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">Lengkapi dulu sebelum terbit:</p>
          <ul className="list-disc space-y-1 pl-5">
            {issues.map((issue) => {
              const where = describeIssuePath(issue.path)
              return (
                <li key={`${issue.path.join('.')}-${issue.message}`}>
                  <a
                    href={`#${sectionAnchor(where.section)}`}
                    className="underline underline-offset-4"
                    onClick={() => openSection(where.section)}
                  >
                    {where.label}
                  </a>
                  : {issue.message}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
