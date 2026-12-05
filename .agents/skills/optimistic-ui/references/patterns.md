# Optimistic UI Reference Patterns

Concrete patterns for stable-key reconciliation, flicker-free optimistic image uploads, TanStack Query mutations, and debounced draft autosave. (No WebSocket/SSE in Temukala.)

## 1. Stable `clientId` State & In-Place Reconciliation

```ts
export type OptimisticStatus = "pending" | "synced" | "failed";

export interface MessageItem {
  clientId: string;        // Immutable React/UI key — NEVER changes
  serverId?: string;       // Filled on reconciliation
  body: string;
  status: OptimisticStatus;
  error?: string;
}

export function insertOptimistic(
  items: MessageItem[],
  body: string
): { next: MessageItem[]; optimistic: MessageItem } {
  const optimistic: MessageItem = {
    clientId: crypto.randomUUID(),
    body,
    status: "pending",
  };
  return { next: [...items, optimistic], optimistic };
}

export function reconcileItem(
  items: MessageItem[],
  serverRecord: { id: string; clientId: string; body: string }
): MessageItem[] {
  const exists = items.some((m) => m.clientId === serverRecord.clientId);
  if (!exists) {
    return [
      ...items,
      {
        clientId: serverRecord.clientId,
        serverId: serverRecord.id,
        body: serverRecord.body,
        status: "synced",
      },
    ];
  }
  return items.map((m) =>
    m.clientId === serverRecord.clientId
      ? { ...m, serverId: serverRecord.id, body: serverRecord.body, status: "synced", error: undefined }
      : m
  );
}
```

Render strictly with `key={item.clientId}` so transitioning from `pending` -> `synced` never remounts the DOM node or replays enter animations.

## 2. Flicker-Free Optimistic Image Handoff

```ts
export async function computeFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function swapToRemoteImageSafely(
  remoteUrl: string,
  localBlobUrl: string,
  applySrc: (src: string) => void
): Promise<void> {
  const preload = new Image();
  preload.src = remoteUrl;
  await preload.decode();          // Wait until fully fetched & decoded off-screen
  applySrc(remoteUrl);             // Swap src with zero blank frame
  URL.revokeObjectURL(localBlobUrl);
}
```

Always lock the image container's geometry (`aspect-ratio` or explicit `width`/`height`) before upload begins so neither the blob preview nor the decoded remote image causes layout shift.

## 3. TanStack Query Optimistic Mutation (list item)

Use for owner-side list edits where the UI result is predictable (e.g. renaming a guest, toggling a guest group, archiving a guest):

```ts
const queryClient = useQueryClient()

const mutation = useMutation({
  mutationFn: (input: RenameGuestInput) => renameGuestFn({ data: input }),
  onMutate: async (input) => {
    await queryClient.cancelQueries({ queryKey: guestKeys.list(input.invitationId) })
    const previous = queryClient.getQueryData<Guest[]>(guestKeys.list(input.invitationId))
    queryClient.setQueryData<Guest[]>(guestKeys.list(input.invitationId), (old = []) =>
      old.map((g) => (g.publicId === input.publicId ? { ...g, name: input.name } : g)),
    )
    return { previous }
  },
  onError: (_err, input, ctx) => {
    queryClient.setQueryData(guestKeys.list(input.invitationId), ctx?.previous)
  },
  onSettled: (_data, _err, input) =>
    queryClient.invalidateQueries({ queryKey: guestKeys.list(input.invitationId) }),
})
```

Rows keep a stable key (`publicId` for existing rows, `clientId` for rows created optimistically) so reconciliation never remounts them.

## 4. Debounced Draft Autosave (invitation editor)

The editor edits one draft document, not a list, so do not use `clientId` list reconciliation. Keep the form state local (TanStack Form) as the source of truth while editing and save it in the background:

- Debounce saves (~800–1500 ms after the last change) and also save on blur / before navigation.
- Send a monotonically increasing `revision` (or `updatedAt` precondition) so the server rejects stale writes instead of overwriting newer content.
- Never overwrite local form state with the server response while the user is typing; only update save metadata (revision, `savedAt`).
- Show a small, non-blocking status: `Saving…` / `Saved` / `Not saved — Retry`. Never discard local edits on failure.
- Only one save in flight at a time; if changes arrive during a save, queue exactly one follow-up save with the latest state.
