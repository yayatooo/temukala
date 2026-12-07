import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { type InvitationContent, invitationContentSchema } from '@/features/content/content.schema'
import { saveDraftFn } from '../../invitations.fn'
import { EDITOR_ERRORS, UNEXPECTED_ERROR } from './editor-labels'

export type SaveStatus =
  | { kind: 'saved' }
  /** Changed in the form, waiting for the pause before saving. */
  | { kind: 'pending' }
  | { kind: 'saving' }
  /** Some field is not valid yet (e.g. an impossible date): nothing is sent until it is. */
  | { kind: 'invalid' }
  /** Another device saved first; saving stops until the page is reloaded. */
  | { kind: 'conflict' }
  | { kind: 'error'; message: string }

const AUTOSAVE_DELAY_MS = 1200

/**
 * Debounced draft autosave (not optimistic, docs/phase-plan.md M7).
 * - Every change marks the draft "pending" at once, so publish/preview never run on an old
 *   draft: they call `flush()` first, which saves right away and reports whether it worked.
 * - Saves run strictly one after another (a promise chain, not render state), each with the
 *   revision the previous save returned.
 * - Leaving the editor saves what is pending; closing the tab with unsaved changes warns.
 */
export function useDraftAutosave(initialRevision: number, onSaved: () => void) {
  const revision = useRef(initialRevision)
  const latest = useRef<InvitationContent | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chain = useRef<Promise<boolean>>(Promise.resolve(true))
  const stopped = useRef(false)
  const onSavedRef = useRef(onSaved)
  onSavedRef.current = onSaved
  const [status, setStatus] = useState<SaveStatus>({ kind: 'saved' })
  const mutation = useMutation({
    mutationFn: (content: InvitationContent) =>
      saveDraftFn({ data: { content, baseRevision: revision.current } }),
  })
  const saveRef = useRef(mutation.mutateAsync)
  saveRef.current = mutation.mutateAsync

  /** A failed save is retried with the next change or flush (a newer change wins). */
  function keepForRetry(content: InvitationContent) {
    latest.current = latest.current ?? content
  }

  /** Sends what is pending (if anything). True when everything is saved afterwards. */
  async function sendPending(): Promise<boolean> {
    const content = latest.current
    if (stopped.current) return false
    if (!content) return true
    latest.current = null
    const parsed = invitationContentSchema.safeParse(content)
    if (!parsed.success) {
      setStatus({ kind: 'invalid' })
      return false
    }
    setStatus({ kind: 'saving' })
    try {
      const result = await saveRef.current(parsed.data)
      if (result.ok) {
        revision.current = result.draftRevision
        onSavedRef.current()
        // A change made while this save was running is sent next.
        if (latest.current) return sendPending()
        setStatus({ kind: 'saved' })
        return true
      }
      if (result.code === 'draft_conflict') {
        stopped.current = true
        setStatus({ kind: 'conflict' })
        return false
      }
      keepForRetry(parsed.data)
      setStatus({ kind: 'error', message: EDITOR_ERRORS[result.code] })
      return false
    } catch {
      keepForRetry(parsed.data)
      setStatus({ kind: 'error', message: UNEXPECTED_ERROR })
      return false
    }
  }

  /** Save now: used before publishing or previewing, and when leaving the editor. */
  function flush(): Promise<boolean> {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    chain.current = chain.current.then(sendPending, sendPending)
    return chain.current
  }

  function schedule(content: InvitationContent) {
    if (stopped.current) return
    latest.current = content
    setStatus({ kind: 'pending' })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS)
  }

  const flushRef = useRef(flush)
  flushRef.current = flush
  // Syncs with the browser: save pending changes when the editor unmounts (e.g. sidebar link).
  // The editor is gone by then, so a failure is reported with a toast.
  useEffect(
    () => () =>
      void flushRef.current().then((saved) => {
        if (!saved && !stopped.current) toast.error('Perubahan terakhir di editor belum tersimpan.')
      }),
    [],
  )

  const unsaved = status.kind !== 'saved' && status.kind !== 'conflict'
  // Syncs with the browser: warn before closing the tab while a change is not saved yet.
  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  return { status, schedule, flush }
}
