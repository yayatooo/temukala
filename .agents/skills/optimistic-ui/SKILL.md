---
name: optimistic-ui
description: When and how to apply optimistic UI updates with TanStack Query (stable keys, rollback, flicker-free image uploads, debounced draft autosave), and when NOT to (guest RSVP, Publish, anything whose server-side validation the user must trust). Use when building or reviewing a user mutation, form submission, media upload, editor save, or fixing flicker/lost focus on server confirmation.
---

# Optimistic UI

Make predictable owner-side mutations feel instant, reconcile in place without remounting, and never pretend success where the server's verdict matters.

Read `references/patterns.md` for code: TanStack Query optimistic mutation, stable-key reconciliation, flicker-free image handoff, debounced autosave.

Adapted from indrazm/personal-skills@f77783b (MIT); see `../LICENSE-THIRD-PARTY.md`.

## When NOT to Be Optimistic

Show a pending state and wait for the server instead:

- **Guest RSVP and wishes submission:** the guest must see a confirmation that is real. Disable the submit button while pending, show the server's result, and keep their input on failure.
- **Publish / unpublish:** publish runs server-side validation and eligibility checks; show "Publishing…" and then the actual outcome or the list of missing fields.
- **Anything whose server-side validation the user must trust:** slug changes (uniqueness, reserved slugs), account/access changes, admin suspension, deletions that cascade, media upload limits.
- **Anything security-relevant:** authorization results are never guessed client-side.

## When to Be Optimistic

Owner-side edits with a predictable result and an easy rollback: renaming or grouping guests, toggling a section's visibility, reordering items, archiving a guest, hiding a wish.

## Core Pattern (TanStack Query)

1. **Snapshot:** `onMutate` cancels the related queries and saves the previous data.
2. **Stable key:** existing rows keep their `publicId` key; rows created optimistically get a `clientId` (`crypto.randomUUID()`) that stays their UI key after the server responds.
3. **Mutate immediately** with `status: "pending"`.
4. **Reconcile in place:** merge server fields into the item matched by key; never swap `key={clientId}` to `key={serverId}`, never key mutable lists by index.
5. **Failure:** toggles/reorders roll back; user-authored content stays with `status: "failed"` and inline Retry/Discard. Never drop user input.
6. **Settle:** `onSettled` invalidates the query so the server stays the source of truth.

## Draft Autosave (invitation editor)

The editor saves one draft document, so it uses **debounced save**, not list + `clientId` reconciliation:

- Local form state (TanStack Form) is the source of truth while editing.
- Debounce saves, also save on blur/navigation; one save in flight, at most one queued.
- Send a revision/`updatedAt` precondition so stale writes are rejected, not silently overwritten.
- Never replace the user's in-progress input with the server response.
- Show a quiet `Saving… / Saved / Not saved — Retry` status.

## Image Uploads (R2)

- Lock the frame first (`aspect-ratio` or explicit size) so nothing shifts.
- Show the local preview via `URL.createObjectURL(file)` with a progress overlay (`opacity`/`transform` only).
- Upload limits and type checks are enforced by the server; the preview is not a promise that the upload succeeded. Show failure clearly and keep the file for retry.
- When the R2 URL is ready, preload and `img.decode()` it off-screen, swap `src`, then `URL.revokeObjectURL` (also on unmount).

## Motion Discipline

Animate only on insertion (one `ease-out` enter, 150–220 ms, `transform` + `opacity`). No re-animation when pending becomes synced; only a subtle indicator change. Respect `prefers-reduced-motion`. See the `motion` skill.

## Red Flags

- Optimistic "RSVP received!" or "Published!" before the server confirms
- Blocking owner-side edits on the network when the result is predictable
- Key swap after confirmation; keys by array index
- Swapping a blob preview to an undecoded remote URL (image blink)
- Losing user input on failure
