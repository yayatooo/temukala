import { useRouter } from '@tanstack/react-router'
import { AlertTriangle, CircleCheck, Eye, ListChecks, Loader2, RefreshCw, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { type InvitationContent, publishableContentSchema } from '@/features/content/content.schema'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { publishInvitationFn } from '../../invitations.fn'
import { CUSTOMER_INVITATION_STATE } from '../invitation-state-labels'
import {
  describeIssuePath,
  EDITOR_ERRORS,
  type EditorState,
  openSection,
  sectionAnchor,
  UNEXPECTED_ERROR,
} from './editor-labels'
import type { SaveStatus } from './use-draft-autosave'

const SAVE_STATUS_TEXT: Record<SaveStatus['kind'], string> = {
  saved: 'Tersimpan',
  pending: 'Belum tersimpan…',
  saving: 'Menyimpan…',
  invalid: 'Belum tersimpan: periksa isian yang ditandai',
  conflict: 'Ada perubahan dari perangkat lain',
  error: 'Belum tersimpan',
}

const ISSUES_ID = 'isian-belum-lengkap'

type PublishBarProps = {
  state: EditorState
  values: InvitationContent
  saveStatus: SaveStatus
  /** Saves pending changes now; true when the draft on the server is up to date. */
  flush: () => Promise<boolean>
  /** Draft or theme differs from what guests see. */
  hasUnpublishedChanges: boolean
  onPublished: () => void
}

/** Sticky bar: save status, preview and publish. The missing-items list sits below it. */
export function PublishBar({
  state,
  values,
  saveStatus,
  flush,
  hasUnpublishedChanges,
  onPublished,
}: PublishBarProps) {
  const router = useRouter()
  const [publishing, setPublishing] = useState(false)
  const [showIssues, setShowIssues] = useState(false)
  const check = publishableContentSchema.safeParse(values)
  const issues = check.success ? [] : check.error.issues
  const live = state.state === 'live'
  const blocked = saveStatus.kind === 'conflict' || saveStatus.kind === 'invalid'
  const stateLabel = CUSTOMER_INVITATION_STATE[state.state]
  const publishLabel = live
    ? 'Terbitkan perubahan'
    : state.everPublished
      ? 'Terbitkan lagi'
      : 'Terbitkan'

  function revealIssues() {
    setShowIssues(true)
    requestAnimationFrame(() =>
      document.getElementById(ISSUES_ID)?.scrollIntoView({ block: 'start' }),
    )
  }

  /** Throws ConfirmActionError with a reason the customer can read (used by the dialog too). */
  async function publish() {
    if (issues.length > 0) {
      revealIssues()
      throw new ConfirmActionError(EDITOR_ERRORS.not_publishable)
    }
    setPublishing(true)
    try {
      // Never publish an older draft: save what was just typed first.
      if (!(await flush())) {
        throw new ConfirmActionError('Perubahan belum tersimpan. Periksa koneksi, lalu coba lagi.')
      }
      const result = await publishInvitationFn({ data: { invitationId: state.invitationId } })
      if (!result.ok) {
        if (result.code === 'not_publishable') revealIssues()
        throw new ConfirmActionError(EDITOR_ERRORS[result.code])
      }
      onPublished()
      await router.invalidate()
      toast.success(live ? 'Perubahan berhasil diterbitkan.' : 'Undangan berhasil diterbitkan.')
    } catch (error) {
      if (error instanceof ConfirmActionError) throw error
      throw new ConfirmActionError(UNEXPECTED_ERROR)
    } finally {
      setPublishing(false)
    }
  }

  async function publishFromBar() {
    try {
      await publish()
    } catch (error) {
      if (error instanceof ConfirmActionError) toast.error(error.message)
    }
  }

  async function openPreview() {
    // Opened right away (a later window.open is blocked as a popup), filled once saved.
    const preview = window.open('', '_blank')
    if (!preview) {
      toast.error('Browser memblokir tab baru. Izinkan pop-up untuk Temukala, lalu coba lagi.')
      return
    }
    const saved = await flush()
    if (!saved) toast.error('Pratinjau menampilkan versi terakhir yang tersimpan.')
    if (!preview.closed) preview.location.href = '/preview'
  }

  return (
    <>
      {/* Sticky from sm: on phones it wraps to ~3 rows and would cover a fifth of the screen. */}
      <div className="sticky top-0 z-10 -mx-4 space-y-3 border-b bg-background/95 px-4 py-3 backdrop-blur max-sm:static max-sm:bg-background max-sm:backdrop-blur-none md:-mx-8 md:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Badge variant={stateLabel.tone}>{stateLabel.label}</Badge>
          <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {saveStatus.kind === 'saving' || saveStatus.kind === 'pending' ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : saveStatus.kind === 'saved' ? (
              <CircleCheck className="size-3.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="size-3.5 text-destructive" aria-hidden="true" />
            )}
            {saveStatus.kind === 'error' ? saveStatus.message : SAVE_STATUS_TEXT[saveStatus.kind]}
          </p>
          <div className="ml-auto flex flex-wrap gap-2">
            {issues.length > 0 ? (
              <Button type="button" variant="ghost" size="sm" onClick={revealIssues}>
                <ListChecks aria-hidden="true" />
                {issues.length} isian belum lengkap
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="sm" onClick={() => void openPreview()}>
              <Eye aria-hidden="true" />
              Pratinjau
              <span className="sr-only">(buka di tab baru)</span>
            </Button>
            {live && !hasUnpublishedChanges ? (
              <Button size="sm" variant="secondary" disabled>
                <CircleCheck aria-hidden="true" />
                Sudah terbit
              </Button>
            ) : state.everPublished ? (
              <Button
                size="sm"
                aria-disabled={blocked || publishing}
                onClick={() => {
                  if (!blocked && !publishing) void publishFromBar()
                }}
              >
                {publishing ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                {publishLabel}
              </Button>
            ) : blocked || issues.length > 0 ? (
              // Nothing to confirm yet: show what stops publishing instead of opening the dialog.
              <Button
                size="sm"
                aria-disabled={blocked}
                onClick={() => {
                  if (issues.length > 0) revealIssues()
                  else toast.error(SAVE_STATUS_TEXT[saveStatus.kind])
                }}
              >
                <Send aria-hidden="true" />
                {publishLabel}
              </Button>
            ) : (
              // The first publish fixes the address for good, so it is confirmed.
              <ConfirmDialog
                trigger={
                  <Button size="sm">
                    <Send aria-hidden="true" />
                    {publishLabel}
                  </Button>
                }
                title="Terbitkan undangan?"
                description={`Tamu dapat membuka undangan di /${state.slug}. Alamat ini tidak bisa diubah lagi setelah terbit.`}
                confirmLabel="Terbitkan"
                onConfirm={publish}
              />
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
              terakhir di halaman ini yang belum tersimpan akan hilang.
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
      </div>
      {showIssues && issues.length > 0 ? (
        <div
          id={ISSUES_ID}
          role="alert"
          className="scroll-mt-28 space-y-2 rounded-lg bg-muted p-4 text-sm"
        >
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
    </>
  )
}
