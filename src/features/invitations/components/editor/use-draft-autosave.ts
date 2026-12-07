import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { type InvitationContent, invitationContentSchema } from '@/features/content/content.schema'
import { saveDraftFn } from '../../invitations.fn'
import { EDITOR_ERRORS, UNEXPECTED_ERROR } from './editor-labels'

export type SaveStatus =
  | { kind: 'saved' }
  | { kind: 'saving' }
  /** Some field is not valid yet (e.g. an impossible date): nothing is sent until it is. */
  | { kind: 'invalid' }
  /** Another device saved first; saving stops until the page is reloaded. */
  | { kind: 'conflict' }
  | { kind: 'error'; message: string }

/**
 * Debounced draft autosave (not optimistic, docs/phase-plan.md M7). Saves run one at a time:
 * a change made while saving is sent right after, with the new revision.
 */
export function useDraftAutosave(initialRevision: number, onSaved: () => void) {
  const revision = useRef(initialRevision)
  const queued = useRef<InvitationContent | null>(null)
  const stopped = useRef(false)
  const [status, setStatus] = useState<SaveStatus>({ kind: 'saved' })
  const mutation = useMutation({
    mutationFn: (content: InvitationContent) =>
      saveDraftFn({ data: { content, baseRevision: revision.current } }),
  })

  function send(content: InvitationContent) {
    setStatus({ kind: 'saving' })
    mutation.mutate(content, {
      onSuccess: (result) => {
        if (result.ok) {
          revision.current = result.draftRevision
          onSaved()
          return
        }
        if (result.code === 'draft_conflict') {
          stopped.current = true
          setStatus({ kind: 'conflict' })
          return
        }
        setStatus({ kind: 'error', message: EDITOR_ERRORS[result.code] })
      },
      onError: () => setStatus({ kind: 'error', message: UNEXPECTED_ERROR }),
      onSettled: (result) => {
        const next = queued.current
        queued.current = null
        if (stopped.current) return
        if (next) send(next)
        else if (result?.ok) setStatus({ kind: 'saved' })
      },
    })
  }

  function save(content: InvitationContent) {
    if (stopped.current) return
    const parsed = invitationContentSchema.safeParse(content)
    if (!parsed.success) {
      setStatus({ kind: 'invalid' })
      return
    }
    if (mutation.isPending) {
      queued.current = parsed.data
      return
    }
    send(parsed.data)
  }

  return { status, save }
}
