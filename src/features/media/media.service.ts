// Customer media in R2 (M6). Server-only. ADR 0014 (presigned URLs, verified on
// confirm, unguessable keys served with an immutable cache).
//
// Upload flow:
//   1. requestUpload: ownership + quota checks, a `pending` row, a presigned PUT URL (5 min).
//   2. The browser PUTs the file straight to R2. The URL signs content-type and content-length,
//      so R2 itself refuses another type or size.
//   3. confirmUpload: reads the stored object (real size, magic bytes) and pins its etag. Valid
//      → `ready`; anything else is deleted. Only the pinned object is ever served, so reusing
//      the URL after confirming cannot replace it. Unconfirmed uploads expire after 15 minutes
//      and are removed the next time that invitation uploads or opens its media (no cron).
import { AwsClient } from 'aws4fetch'
import { and, desc, eq, inArray, lt, sql } from 'drizzle-orm'
import { AUDIT_ACTIONS } from '@/features/audit/audit.schema'
import { auditInsert } from '@/features/audit/audit.service'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { getReferencedMediaIds } from '@/features/content/content-media'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from '@/server/db'
import { env } from '@/server/env'
import { checkPublicReadRateLimit, type RateLimiter } from '@/server/rate-limit'
import type { ResolvedMedia } from '@/themes/types'
import { MEDIA_LIMITS, type RequestUploadInput } from './media.schema'
import { type Media, media } from './media.table'

export const UPLOAD_URL_TTL_SECONDS = 5 * 60
export const STALE_PENDING_MS = 15 * 60 * 1000

const EXTENSION: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'audio/mpeg': 'mp3',
}

export type MediaErrorCode =
  | 'no_invitation'
  | 'not_found'
  | 'quota_images'
  | 'quota_audio'
  | 'quota_bytes'
  | 'upload_missing'
  | 'upload_expired'
  | 'invalid_file'
  | 'in_use'

export class MediaError extends Error {
  constructor(readonly code: MediaErrorCode) {
    super(code)
  }
}

// ---------------------------------------------------------------------------------------
// Ownership
// ---------------------------------------------------------------------------------------

/** The customer's (only) invitation; media always belongs to it. */
async function getOwnInvitation(ownerId: string) {
  const [row] = await getDb()
    .select({
      id: invitation.id,
      draftContent: invitation.draftContent,
      publishedContent: invitation.publishedContent,
    })
    .from(invitation)
    .where(eq(invitation.ownerId, ownerId))
    .limit(1)
  if (!row) throw new MediaError('no_invitation')
  return row
}

/** A media row of the customer's own invitation, or `not_found` (never another customer's). */
async function getOwnMedia(ownerId: string, mediaId: string) {
  const own = await getOwnInvitation(ownerId)
  const [row] = await getDb()
    .select()
    .from(media)
    .where(and(eq(media.id, mediaId), eq(media.invitationId, own.id)))
    .limit(1)
  if (!row) throw new MediaError('not_found')
  return { own, row }
}

/** Ids used by the draft or the published snapshot: such media must not be deleted. */
function referencedIds(own: { draftContent: unknown; publishedContent: unknown }) {
  const ids = new Set(getReferencedMediaIds(parseStoredContent(own.draftContent)))
  if (own.publishedContent) {
    for (const id of getReferencedMediaIds(parseStoredContent(own.publishedContent))) ids.add(id)
  }
  return ids
}

// ---------------------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------------------

/**
 * Bucket layout (Yato, 2026-12-07): one folder per module, then per kind, then a random name:
 * `media/images/<32 hex>.webp`, `media/audio/<32 hex>.mp3`. Never a customer name or id.
 */
const KEY_PREFIX = 'media/'
const KIND_FOLDER = { image: 'images', audio: 'audio' } as const

function newObjectKey(kind: keyof typeof KIND_FOLDER, mime: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${KEY_PREFIX}${KIND_FOLDER[kind]}/${hex}.${EXTENSION[mime] ?? 'bin'}`
}

/**
 * The R2 signing settings, checked once per use: a mistake in `.dev.vars` or the production
 * secrets fails here with a clear message instead of a broken upload URL in the browser.
 */
export function readR2SigningConfig(vars: {
  R2_ACCOUNT_ID?: string
  R2_ACCESS_KEY_ID?: string
  R2_SECRET_ACCESS_KEY?: string
  R2_BUCKET_NAME?: string
}) {
  const problems: string[] = []
  const accountId = vars.R2_ACCOUNT_ID?.trim() ?? ''
  if (!/^[0-9a-f]{32}$/.test(accountId)) {
    problems.push('R2_ACCOUNT_ID must be the 32-character account id (not a URL)')
  }
  for (const name of ['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME'] as const) {
    if (!vars[name]?.trim()) problems.push(`${name} is missing`)
  }
  if (problems.length > 0) {
    throw new Error(
      `R2 upload signing is not configured: ${problems.join('; ')}. See docs/runbook.md §3e.`,
    )
  }
  return {
    accountId,
    accessKeyId: vars.R2_ACCESS_KEY_ID?.trim() ?? '',
    secretAccessKey: vars.R2_SECRET_ACCESS_KEY?.trim() ?? '',
    bucketName: vars.R2_BUCKET_NAME?.trim() ?? '',
  }
}

/**
 * A PUT URL for this one object, valid for a few minutes (signed with the R2 API token). The
 * exact content type and length are part of the signature: R2 refuses any other.
 */
export async function presignUploadUrl(key: string, mime: string, size: number) {
  const config = readR2SigningConfig(env)
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: 's3',
    region: 'auto',
  })
  const url = new URL(
    `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucketName}/${key}`,
  )
  url.searchParams.set('X-Amz-Expires', String(UPLOAD_URL_TTL_SECONDS))
  const signed = await client.sign(url.toString(), {
    method: 'PUT',
    headers: { 'content-type': mime, 'content-length': String(size) },
    // aws4fetch leaves content-type/length out by default; we want R2 to enforce them.
    aws: { signQuery: true, allHeaders: true },
  })
  return signed.url
}

/** Removes uploads that were never confirmed (abandoned or failed), objects first. */
async function removeStalePending(invitationId: string, now: Date) {
  const cutoff = new Date(now.getTime() - STALE_PENDING_MS)
  const stale = await getDb()
    .select({ id: media.id, key: media.key })
    .from(media)
    .where(
      and(
        eq(media.invitationId, invitationId),
        eq(media.status, 'pending'),
        lt(media.createdAt, cutoff),
      ),
    )
  if (stale.length === 0) return
  await env.MEDIA.delete(stale.map((row) => row.key))
  const staleIds = stale.map((row) => row.id)
  await getDb()
    .delete(media)
    .where(and(inArray(media.id, staleIds), eq(media.status, 'pending')))
}

/** Counts pending uploads too, so parallel requests cannot pass the quota together. */
async function checkQuota(invitationId: string, upload: RequestUploadInput) {
  const [usage] = await getDb()
    .select({
      images: sql<number>`count(case when ${media.kind} = 'image' then 1 end)`,
      audios: sql<number>`count(case when ${media.kind} = 'audio' then 1 end)`,
      bytes: sql<number>`coalesce(sum(${media.size}), 0)`,
    })
    .from(media)
    .where(eq(media.invitationId, invitationId))
  const current = usage ?? { images: 0, audios: 0, bytes: 0 }
  if (upload.kind === 'image' && current.images >= MEDIA_LIMITS.images) {
    throw new MediaError('quota_images')
  }
  if (upload.kind === 'audio' && current.audios >= MEDIA_LIMITS.audios) {
    throw new MediaError('quota_audio')
  }
  if (current.bytes + upload.size > MEDIA_LIMITS.totalBytes) throw new MediaError('quota_bytes')
}

export async function requestUpload(input: {
  ownerId: string
  upload: RequestUploadInput
  now: Date
}) {
  const own = await getOwnInvitation(input.ownerId)
  await removeStalePending(own.id, input.now)
  await checkQuota(own.id, input.upload)

  const id = crypto.randomUUID()
  const key = newObjectKey(input.upload.kind, input.upload.mime)
  await getDb()
    .insert(media)
    .values({
      id,
      invitationId: own.id,
      key,
      kind: input.upload.kind,
      mime: input.upload.mime,
      size: input.upload.size,
      width: input.upload.kind === 'image' ? input.upload.width : null,
      height: input.upload.kind === 'image' ? input.upload.height : null,
      rightsConfirmedAt: input.upload.kind === 'audio' ? input.now : null,
      createdAt: input.now,
    })
  return {
    mediaId: id,
    uploadUrl: await presignUploadUrl(key, input.upload.mime, input.upload.size),
    contentType: input.upload.mime,
  }
}

/** Does the start of the file match its declared type? (Never trust the browser's label.) */
export function hasExpectedSignature(mime: string, head: Uint8Array) {
  const ascii = (from: number, text: string) =>
    [...text].every((char, index) => head[from + index] === char.charCodeAt(0))
  if (mime === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff
  if (mime === 'image/webp') return ascii(0, 'RIFF') && ascii(8, 'WEBP')
  if (mime === 'image/png') {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    return png.every((byte, index) => head[index] === byte)
  }
  if (mime === 'audio/mpeg') {
    // An ID3 tag, or an MPEG audio frame header (11 sync bits).
    const frameSync = head[0] === 0xff && ((head[1] ?? 0) & 0xe0) === 0xe0
    return ascii(0, 'ID3') || frameSync
  }
  return false
}

/** Discards an upload that failed the checks: object and row. */
async function rejectUpload(row: Media) {
  await env.MEDIA.delete(row.key)
  await getDb().delete(media).where(eq(media.id, row.id))
}

export async function confirmUpload(input: { ownerId: string; mediaId: string; now: Date }) {
  const { row } = await getOwnMedia(input.ownerId, input.mediaId)
  if (row.status === 'ready') return toLibraryItem(row, false)
  // Expired uploads belong to the clean-up; confirming them could race with it.
  if (row.createdAt.getTime() < input.now.getTime() - STALE_PENDING_MS) {
    await rejectUpload(row)
    throw new MediaError('upload_expired')
  }

  const stored = await env.MEDIA.get(row.key, { range: { offset: 0, length: 12 } })
  if (!stored) throw new MediaError('upload_missing')
  const head = new Uint8Array(await stored.arrayBuffer())
  // R2 already enforced the signed size and type; check the bytes themselves too.
  if (stored.size !== row.size || !hasExpectedSignature(row.mime, head)) {
    await rejectUpload(row)
    throw new MediaError('invalid_file')
  }

  await getDb().batch([
    getDb()
      .update(media)
      .set({ status: 'ready', readyAt: input.now, etag: stored.etag })
      .where(and(eq(media.id, row.id), eq(media.status, 'pending'))),
    auditInsert({
      actor: { type: 'user', userId: input.ownerId },
      action: AUDIT_ACTIONS.mediaUploaded,
      target: { type: 'media', id: row.id },
      metadata: row.kind === 'audio' ? { kind: 'audio', rightsConfirmed: true } : { kind: 'image' },
    }),
  ])
  return toLibraryItem({ ...row, status: 'ready', readyAt: input.now, etag: stored.etag }, false)
}

// ---------------------------------------------------------------------------------------
// Library and delete
// ---------------------------------------------------------------------------------------

/** Public URL of a stored object: `/api/media/images/<name>` (the module folder is implied). */
export function mediaUrl(key: string) {
  return `/api/media/${key.slice(KEY_PREFIX.length)}`
}

function toLibraryItem(row: Media, inUse: boolean) {
  return {
    id: row.id,
    kind: row.kind,
    url: mediaUrl(row.key),
    mime: row.mime,
    size: row.size,
    width: row.width,
    height: row.height,
    createdAt: row.createdAt,
    inUse,
  }
}

export type MediaLibraryItem = ReturnType<typeof toLibraryItem>

/** The customer's ready media, newest first, with usage by draft or published content. */
export async function listMedia(input: { ownerId: string; now: Date }) {
  const own = await getOwnInvitation(input.ownerId)
  await removeStalePending(own.id, input.now)
  const rows = await getDb()
    .select()
    .from(media)
    .where(and(eq(media.invitationId, own.id), eq(media.status, 'ready')))
    .orderBy(desc(media.createdAt))
  const inUse = referencedIds(own)
  const items = rows.map((row) => toLibraryItem(row, inUse.has(row.id)))
  return {
    items,
    usage: {
      images: items.filter((item) => item.kind === 'image').length,
      audios: items.filter((item) => item.kind === 'audio').length,
      bytes: items.reduce((total, item) => total + item.size, 0),
    },
  }
}

export async function deleteMedia(input: { ownerId: string; mediaId: string }) {
  const { own, row } = await getOwnMedia(input.ownerId, input.mediaId)
  if (referencedIds(own).has(row.id)) throw new MediaError('in_use')

  await getDb().batch([
    getDb().delete(media).where(eq(media.id, row.id)),
    auditInsert({
      actor: { type: 'user', userId: input.ownerId },
      action: AUDIT_ACTIONS.mediaDeleted,
      target: { type: 'media', id: row.id },
      metadata: { kind: row.kind },
    }),
  ])
  // After the row: a leftover object without a row is never served (serving needs the row).
  try {
    await env.MEDIA.delete(row.key)
  } catch (error) {
    console.error('Media: object could not be deleted from R2.', {
      mediaId: row.id,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

// ---------------------------------------------------------------------------------------
// Public invitation and serving
// ---------------------------------------------------------------------------------------

/**
 * Media for the public page: only ready files of this invitation that the content uses. A
 * content reference to another invitation's media id resolves to nothing.
 */
export async function resolveInvitationMedia(input: {
  invitationId: string
  content: Parameters<typeof getReferencedMediaIds>[0]
}): Promise<Record<string, ResolvedMedia>> {
  const ids = getReferencedMediaIds(input.content)
  if (ids.length === 0) return {}
  const rows = await getDb()
    .select()
    .from(media)
    .where(
      and(
        eq(media.invitationId, input.invitationId),
        eq(media.status, 'ready'),
        inArray(media.id, ids),
      ),
    )
  return Object.fromEntries(
    rows.map((row) => [
      row.id,
      { url: mediaUrl(row.key), width: row.width ?? 0, height: row.height ?? 0, alt: '' },
    ]),
  )
}

// The part of a media URL after /api/media/; the object key is KEY_PREFIX + this.
const PUBLIC_PATH_PATTERN = /^(images\/[0-9a-f]{32}\.(webp|jpg|png)|audio\/[0-9a-f]{32}\.mp3)$/

/** Keys are random and never reused, so browsers may keep a file forever (ADR 0014). */
const BROWSER_CACHE_CONTROL = 'public, max-age=31536000, immutable'

const notFound = () =>
  new Response('Tidak ditemukan', { status: 404, headers: { 'cache-control': 'no-store' } })

/**
 * The single byte range a request asks for, checked against the file size: `full` when there
 * is no usable Range header (absent, malformed or multi-range: answer with the whole file),
 * `unsatisfiable` when it starts past the end. Parsed here so the answer never depends on how
 * R2 reports bad ranges.
 */
export function parseByteRange(
  header: string | null,
  size: number,
): { offset: number; length: number } | 'full' | 'unsatisfiable' {
  // The unit name is case-insensitive (RFC 9110).
  const match = header ? /^bytes=(\d*)-(\d*)$/i.exec(header.trim()) : null
  if (!match) return 'full'
  const [, startText = '', endText = ''] = match
  if (startText === '' && endText === '') return 'full'
  if (startText === '') {
    // Suffix range: the last N bytes.
    const suffix = Number(endText)
    if (suffix === 0) return 'unsatisfiable'
    const length = Math.min(suffix, size)
    return { offset: size - length, length }
  }
  const start = Number(startText)
  if (start >= size) return 'unsatisfiable'
  const end = endText === '' ? size - 1 : Math.min(Number(endText), size - 1)
  if (end < start) return 'full'
  return { offset: start, length: end - start + 1 }
}

/**
 * GET /api/media/<images|audio>/<name>. Only ready media, and only the exact object that passed the checks
 * (pinned etag). Keys are random and never change, so the response may be cached forever
 * (ADR 0014). Supports one byte range for audio seeking.
 */
export async function serveMedia(request: Request, publicPath: string) {
  if (!PUBLIC_PATH_PATTERN.test(publicPath)) return notFound()
  const key = `${KEY_PREFIX}${publicPath}`
  const [row] = await getDb()
    .select({ mime: media.mime, etag: media.etag, size: media.size })
    .from(media)
    .where(and(eq(media.key, key), eq(media.status, 'ready')))
    .limit(1)
  if (!row?.etag) return notFound()

  const range = parseByteRange(request.headers.get('range'), row.size)
  if (range === 'unsatisfiable') {
    return new Response(null, {
      status: 416,
      headers: { 'content-range': `bytes */${row.size}`, 'cache-control': 'no-store' },
    })
  }
  // A replacement uploaded later fails the etag condition and is never served.
  const object = await env.MEDIA.get(key, {
    onlyIf: { etagMatches: row.etag },
    ...(range === 'full' ? {} : { range }),
  })
  if (!object || !('body' in object)) return notFound()

  const headers = new Headers({
    'content-type': row.mime,
    'cache-control': BROWSER_CACHE_CONTROL,
    'x-content-type-options': 'nosniff',
    'accept-ranges': 'bytes',
    etag: object.httpEtag,
  })
  if (range !== 'full' && range.length < object.size) {
    const end = range.offset + range.length - 1
    headers.set('content-range', `bytes ${range.offset}-${end}/${object.size}`)
    headers.set('content-length', String(range.length))
    return new Response(object.body, { status: 206, headers })
  }
  headers.set('content-length', String(object.size))
  return new Response(object.body, { status: 200, headers })
}

/**
 * Editor (M7): media ids in `content` that this invitation may not use: unknown, another
 * customer's, not ready, or the wrong kind (a photo slot needs an image, music needs audio).
 */
export async function findUnusableMediaRefs(input: {
  invitationId: string
  content: InvitationContent
}): Promise<string[]> {
  // Each slot with the kind it needs (the same id may sit in two slots with different needs).
  const content = input.content
  const slots: { id: string; kind: 'image' | 'audio' }[] = [
    ...getReferencedMediaIds({ ...content, music: { enabled: false } }).map((id) => ({
      id,
      kind: 'image' as const,
    })),
    ...(content.music.track ? [{ id: content.music.track.mediaId, kind: 'audio' as const }] : []),
  ]
  if (slots.length === 0) return []

  const rows = await getDb()
    .select({ id: media.id, kind: media.kind })
    .from(media)
    .where(
      and(
        eq(media.invitationId, input.invitationId),
        eq(media.status, 'ready'),
        inArray(media.id, [...new Set(slots.map((slot) => slot.id))]),
      ),
    )
  const kindOf = new Map(rows.map((row) => [row.id, row.kind]))
  return [
    ...new Set(slots.filter((slot) => kindOf.get(slot.id) !== slot.kind).map((slot) => slot.id)),
  ]
}

/** How long an edge (data centre) keeps a media file: a deleted file is gone within a day. */
const EDGE_CACHE_SECONDS = 24 * 60 * 60

/**
 * The public media route (D12): files come from the data centre's cache when it has them, so a
 * popular invitation does not read D1 and R2 for every guest. Only cache misses count against
 * the per-address read limit, since only they cost quota. Range requests (audio seeking) skip
 * the cache.
 */
export async function servePublicMedia(
  request: Request,
  publicPath: string,
  input: { ip: string | null; limiter: RateLimiter; cache: Cache },
) {
  const cacheable = request.method === 'GET' && !request.headers.has('range')
  if (cacheable) {
    const cached = await input.cache.match(request)
    if (cached) {
      // The edge copy carries the edge lifetime; browsers still get the immutable one (ADR 0014).
      const hit = new Response(cached.body, cached)
      hit.headers.set('cache-control', BROWSER_CACHE_CONTROL)
      return hit
    }
  }
  if (!(await checkPublicReadRateLimit({ ip: input.ip, scope: 'media', limiter: input.limiter }))) {
    return new Response('Too Many Requests', {
      status: 429,
      headers: { 'retry-after': '60', 'cache-control': 'no-store' },
    })
  }
  const response = await serveMedia(request, publicPath)
  if (cacheable && response.status === 200) {
    // The edge copy expires sooner than the browser one (which may keep it, ADR 0014).
    const edgeCopy = new Response(response.clone().body, response)
    edgeCopy.headers.set('cache-control', `public, max-age=${EDGE_CACHE_SECONDS}`)
    await input.cache.put(request, edgeCopy)
  }
  return response
}
