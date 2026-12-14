import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { auditLog } from '@/features/audit/audit.table'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'
import { type InvitationContent, parseStoredContent } from '@/features/content/content.schema'
import { withoutMediaReferences } from '@/features/content/content-media'
import { createInvitation, publishInvitation } from '@/features/invitations/invitations.service'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from '@/server/db'
import sample from '@/themes/fixtures/sample-invitation.json'
import { MEDIA_LIMITS, requestUploadSchema } from './media.schema'
import {
  confirmUpload,
  deleteMedia,
  hasExpectedSignature,
  listMedia,
  parseByteRange,
  readR2SigningConfig,
  requestUpload,
  resolveInvitationMedia,
  STALE_PENDING_MS,
  serveMedia,
  servePublicMedia,
} from './media.service'
import { media } from './media.table'

const NOW = new Date('2027-01-01T03:00:00Z')

// Real file starts (magic bytes), padded to the declared size.
const JPEG = [0xff, 0xd8, 0xff, 0xe0]
const WEBP = [...'RIFF']
  .map((c) => c.charCodeAt(0))
  .concat(
    [0, 0, 0, 0],
    [...'WEBP'].map((c) => c.charCodeAt(0)),
  )
const MP3 = [...'ID3'].map((c) => c.charCodeAt(0))
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const fileOf = (start: number[], size: number) => {
  const bytes = new Uint8Array(size)
  bytes.set(start)
  return bytes
}

// D1 is shared by the tests in this file: every customer is unique.
async function customerWithInvitation(email: string, content?: InvitationContent) {
  const owner = await createUser(email)
  const created = await createInvitation({
    ownerId: owner.id,
    themeId: 'classic',
    actor: SYSTEM,
    content,
  })
  return { ownerId: owner.id, invitationId: created.id }
}

const image = (size = 1000) =>
  ({ kind: 'image', mime: 'image/jpeg', size, width: 1600, height: 1200 }) as const

/** `media/images/x.jpg` → `images/x.jpg`, the part of the public URL after /api/media/. */
const pathOf = (key: string) => key.replace(/^media\//, '')

/** What the browser does with the presigned URL: put the bytes into the bucket. */
async function uploadAs(mediaId: string, bytes: Uint8Array) {
  const [row] = await getDb().select().from(media).where(eq(media.id, mediaId))
  if (!row) throw new Error('no media row')
  await env.MEDIA.put(row.key, bytes)
  return row.key
}

async function uploadImage(ownerId: string, start = JPEG, size = 1000) {
  const { mediaId } = await requestUpload({ ownerId, upload: image(size), now: NOW })
  const key = await uploadAs(mediaId, fileOf(start, size))
  return { mediaId, key }
}

describe('upload', () => {
  it('hands out a short-lived signed PUT URL for this one object, then confirms a valid file', async () => {
    const { ownerId } = await customerWithInvitation('unggah@example.com')

    const requested = await requestUpload({ ownerId, upload: image(), now: NOW })
    const url = new URL(requested.uploadUrl)
    expect(url.origin).toBe('https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com')
    expect(url.pathname).toMatch(/^\/temukala-media-test\/media\/images\/[0-9a-f]{32}\.jpg$/)
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300')
    expect(url.searchParams.get('X-Amz-Credential')).toContain('test-access-key-id')
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/)
    // R2 itself refuses a different type or size: both are part of the signature.
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;content-type;host')

    await uploadAs(requested.mediaId, fileOf(JPEG, 1000))
    const item = await confirmUpload({ ownerId, mediaId: requested.mediaId, now: NOW })

    expect(item).toMatchObject({ kind: 'image', width: 1600, height: 1200, inUse: false })
    expect((await listMedia({ ownerId, now: NOW })).items.map((entry) => entry.id)).toEqual([
      requested.mediaId,
    ])
    const audits = await getDb()
      .select()
      .from(auditLog)
      .where(eq(auditLog.targetId, requested.mediaId))
    expect(audits.map((entry) => entry.action)).toEqual(['media.uploaded'])
  })

  it.each([
    ['a renamed file (PNG bytes declared as JPEG)', PNG, 1000, 1000],
    ['a size different from the one declared', JPEG, 1000, 5000],
  ])('rejects %s and removes it', async (_label, start, declared, stored) => {
    const { ownerId } = await customerWithInvitation(
      `palsu-${declared}-${stored}-${start[0]}@example.com`,
    )
    const { mediaId } = await requestUpload({ ownerId, upload: image(declared), now: NOW })
    const key = await uploadAs(mediaId, fileOf(start, stored))

    await expect(confirmUpload({ ownerId, mediaId, now: NOW })).rejects.toMatchObject({
      code: 'invalid_file',
    })
    expect(await env.MEDIA.head(key)).toBeNull()
    expect(await getDb().select().from(media).where(eq(media.id, mediaId))).toHaveLength(0)
  })

  it('keeps a request pending while nothing has been uploaded yet', async () => {
    const { ownerId } = await customerWithInvitation('belum-unggah@example.com')
    const { mediaId } = await requestUpload({ ownerId, upload: image(), now: NOW })

    await expect(confirmUpload({ ownerId, mediaId, now: NOW })).rejects.toMatchObject({
      code: 'upload_missing',
    })
    const [row] = await getDb().select().from(media).where(eq(media.id, mediaId))
    expect(row?.status).toBe('pending')
  })

  it('refuses requests outside the allowed types and sizes (before any URL is signed)', () => {
    const refused = [
      { ...image(), size: MEDIA_LIMITS.imageBytes + 1 },
      // SVG can carry scripts; GIF is not a pilot format. (PNG is allowed since P13.)
      { ...image(), mime: 'image/svg+xml' },
      { ...image(), mime: 'image/gif' },
      { ...image(), width: MEDIA_LIMITS.imageMaxSide + 1 },
      { kind: 'audio', mime: 'audio/mpeg', size: 1000 },
      {
        kind: 'audio',
        mime: 'audio/mpeg',
        size: MEDIA_LIMITS.audioBytes + 1,
        rightsConfirmed: true,
      },
      { kind: 'audio', mime: 'audio/wav', size: 1000, rightsConfirmed: true },
    ]
    for (const upload of refused) expect(requestUploadSchema.safeParse(upload).success).toBe(false)
    expect(
      requestUploadSchema.safeParse({
        kind: 'audio',
        mime: 'audio/mpeg',
        size: 1000,
        rightsConfirmed: true,
      }).success,
    ).toBe(true)
  })

  it('recognises file signatures', () => {
    expect(hasExpectedSignature('image/jpeg', fileOf(JPEG, 12))).toBe(true)
    expect(hasExpectedSignature('image/webp', fileOf(WEBP, 12))).toBe(true)
    expect(hasExpectedSignature('audio/mpeg', fileOf(MP3, 12))).toBe(true)
    expect(hasExpectedSignature('audio/mpeg', fileOf([0xff, 0xfb, 0x90], 12))).toBe(true)
    expect(hasExpectedSignature('image/webp', fileOf(JPEG, 12))).toBe(false)
    expect(hasExpectedSignature('audio/mpeg', fileOf(PNG, 12))).toBe(false)
    // PNG: only for transparent images when the browser cannot encode WebP (Safari, P13).
    expect(hasExpectedSignature('image/png', fileOf(PNG, 12))).toBe(true)
    expect(hasExpectedSignature('image/png', fileOf(JPEG, 12))).toBe(false)
    // The whole 8-byte signature, not just its first byte.
    expect(hasExpectedSignature('image/png', fileOf([0x89, 0x00, 0x4e, 0x47], 12))).toBe(false)
  })

  it('stores and serves a transparent PNG as PNG (Safari cannot encode WebP)', async () => {
    const { ownerId } = await customerWithInvitation('png-transparan@example.com')
    const { mediaId } = await requestUpload({
      ownerId,
      upload: { kind: 'image', mime: 'image/png', size: 1000, width: 800, height: 600 },
      now: NOW,
    })
    const key = await uploadAs(mediaId, fileOf(PNG, 1000))
    expect(key).toMatch(/^media\/images\/[0-9a-f]{32}\.png$/)
    await confirmUpload({ ownerId, mediaId, now: NOW })

    const served = await serveMedia(
      new Request(`http://localhost/api/media/${pathOf(key)}`),
      pathOf(key),
    )
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/png')
  })

  it('refuses customers without an invitation', async () => {
    const lonely = await createUser('tanpa-undangan-media@example.com')
    await expect(
      requestUpload({ ownerId: lonely.id, upload: image(), now: NOW }),
    ).rejects.toMatchObject({
      code: 'no_invitation',
    })
  })
})

describe('quota (pending uploads count too)', () => {
  it('limits photos, music and total bytes per invitation', async () => {
    const { ownerId, invitationId } = await customerWithInvitation('kuota@example.com')
    for (let index = 0; index < MEDIA_LIMITS.images; index++) {
      await requestUpload({ ownerId, upload: image(), now: NOW })
    }
    await expect(requestUpload({ ownerId, upload: image(), now: NOW })).rejects.toMatchObject({
      code: 'quota_images',
    })

    const audio = { kind: 'audio', mime: 'audio/mpeg', size: 1000, rightsConfirmed: true } as const
    await requestUpload({ ownerId, upload: audio, now: NOW })
    await expect(requestUpload({ ownerId, upload: audio, now: NOW })).rejects.toMatchObject({
      code: 'quota_audio',
    })

    const other = await customerWithInvitation('kuota-bytes@example.com')
    await getDb()
      .insert(media)
      .values({
        id: 'besar',
        invitationId: other.invitationId,
        key: `media/images/${'a'.repeat(32)}.jpg`,
        kind: 'image',
        mime: 'image/jpeg',
        size: MEDIA_LIMITS.totalBytes - 500,
        createdAt: NOW,
      })
    await expect(
      requestUpload({ ownerId: other.ownerId, upload: image(1000), now: NOW }),
    ).rejects.toMatchObject({ code: 'quota_bytes' })
    expect(invitationId).toBeDefined()
  })

  it('removes abandoned uploads after 15 minutes, so they stop counting', async () => {
    const { ownerId } = await customerWithInvitation('terbengkalai@example.com')
    const abandoned = await uploadImage(ownerId)
    const later = new Date(NOW.getTime() + STALE_PENDING_MS + 1)

    await requestUpload({ ownerId, upload: image(), now: later })

    expect(await getDb().select().from(media).where(eq(media.id, abandoned.mediaId))).toHaveLength(
      0,
    )
    expect(await env.MEDIA.head(abandoned.key)).toBeNull()
  })
})

describe('tenant isolation', () => {
  it("customer B can neither see, confirm nor delete customer A's media", async () => {
    const a = await customerWithInvitation('media-a@example.com')
    const b = await customerWithInvitation('media-b@example.com')
    const { mediaId } = await uploadImage(a.ownerId)

    await expect(confirmUpload({ ownerId: b.ownerId, mediaId, now: NOW })).rejects.toMatchObject({
      code: 'not_found',
    })
    await expect(deleteMedia({ ownerId: b.ownerId, mediaId })).rejects.toMatchObject({
      code: 'not_found',
    })
    await confirmUpload({ ownerId: a.ownerId, mediaId, now: NOW })
    expect((await listMedia({ ownerId: b.ownerId, now: NOW })).items).toEqual([])
    expect(await getDb().select().from(media).where(eq(media.id, mediaId))).toHaveLength(1)
  })

  it("never resolves another invitation's media, even if the content points at it", async () => {
    const a = await customerWithInvitation('resolve-a@example.com')
    const b = await customerWithInvitation('resolve-b@example.com')
    const own = await uploadImage(b.ownerId)
    await confirmUpload({ ownerId: b.ownerId, mediaId: own.mediaId, now: NOW })
    const foreign = await uploadImage(a.ownerId)
    await confirmUpload({ ownerId: a.ownerId, mediaId: foreign.mediaId, now: NOW })
    const pending = await uploadImage(b.ownerId)

    const content = parseStoredContent(structuredClone(sample))
    content.gallery = {
      enabled: true,
      photos: [
        { mediaId: own.mediaId },
        { mediaId: foreign.mediaId },
        { mediaId: pending.mediaId },
      ],
    }
    const resolved = await resolveInvitationMedia({ invitationId: b.invitationId, content })

    expect(Object.keys(resolved)).toEqual([own.mediaId])
    expect(resolved[own.mediaId]).toMatchObject({
      url: `/api/media/${pathOf(own.key)}`,
      width: 1600,
      height: 1200,
    })
  })
})

describe('delete', () => {
  async function readyImage(ownerId: string) {
    const uploaded = await uploadImage(ownerId)
    await confirmUpload({ ownerId, mediaId: uploaded.mediaId, now: NOW })
    return uploaded
  }

  it('refuses media still used by the draft or by the published snapshot', async () => {
    const sampleWithoutMedia = () =>
      withoutMediaReferences(parseStoredContent(structuredClone(sample)))
    const { ownerId, invitationId } = await customerWithInvitation(
      'hapus-dipakai@example.com',
      sampleWithoutMedia(),
    )
    const photo = await readyImage(ownerId)
    const setDraft = async (mediaId?: string) => {
      const content = sampleWithoutMedia()
      content.cover.photo = mediaId ? { mediaId } : undefined
      await getDb()
        .update(invitation)
        .set({ draftContent: content })
        .where(eq(invitation.id, invitationId))
    }

    await setDraft(photo.mediaId)
    await expect(deleteMedia({ ownerId, mediaId: photo.mediaId })).rejects.toMatchObject({
      code: 'in_use',
    })

    // Published with the photo, then removed from the draft only: guests still see it.
    await publishInvitation({ invitationId, ownerId, now: NOW })
    await setDraft(undefined)
    await expect(deleteMedia({ ownerId, mediaId: photo.mediaId })).rejects.toMatchObject({
      code: 'in_use',
    })
    expect((await listMedia({ ownerId, now: NOW })).items[0]?.inUse).toBe(true)
  })

  it('deletes unused media: row, object and an audit entry', async () => {
    const { ownerId } = await customerWithInvitation('hapus-bebas@example.com')
    const photo = await readyImage(ownerId)

    await deleteMedia({ ownerId, mediaId: photo.mediaId })

    expect(await getDb().select().from(media).where(eq(media.id, photo.mediaId))).toHaveLength(0)
    expect(await env.MEDIA.head(photo.key)).toBeNull()
    const audits = await getDb().select().from(auditLog).where(eq(auditLog.targetId, photo.mediaId))
    expect(audits.map((entry) => entry.action).sort()).toEqual(['media.deleted', 'media.uploaded'])
  })
})

describe('serving /api/media/<key>', () => {
  it('serves ready media with its stored type and an immutable cache, and supports ranges', async () => {
    const { ownerId } = await customerWithInvitation('sajikan@example.com')
    const { mediaId, key } = await uploadImage(ownerId, JPEG, 1000)
    await confirmUpload({ ownerId, mediaId, now: NOW })

    const full = await serveMedia(
      new Request(`http://localhost/api/media/${pathOf(key)}`),
      pathOf(key),
    )
    expect(full.status).toBe(200)
    expect(full.headers.get('content-type')).toBe('image/jpeg')
    expect(full.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    expect(full.headers.get('x-content-type-options')).toBe('nosniff')
    expect((await full.arrayBuffer()).byteLength).toBe(1000)

    const partial = await serveMedia(
      new Request(`http://localhost/api/media/${pathOf(key)}`, {
        headers: { range: 'bytes=0-99' },
      }),
      pathOf(key),
    )
    expect(partial.status).toBe(206)
    expect(partial.headers.get('content-range')).toBe('bytes 0-99/1000')
    expect((await partial.arrayBuffer()).byteLength).toBe(100)
  })

  it('answers 404 for pending uploads, unknown keys and malformed paths', async () => {
    const { ownerId } = await customerWithInvitation('sajikan-tidak@example.com')
    const pending = await uploadImage(ownerId)

    const unknown = `images/${'b'.repeat(32)}.jpg`
    for (const path of [pathOf(pending.key), unknown, pending.key, '../rahasia', 'images/x.html']) {
      const response = await serveMedia(new Request(`http://localhost/api/media/${path}`), path)
      expect(response.status).toBe(404)
    }
  })
})

describe('public media route: edge cache and read limit (D12)', () => {
  function countingLimiter(allowed: boolean) {
    let calls = 0
    return {
      get calls() {
        return calls
      },
      limit: async () => {
        calls += 1
        return { success: allowed }
      },
    }
  }

  async function servedImage(email: string) {
    const { ownerId } = await customerWithInvitation(email)
    const { mediaId, key } = await uploadImage(ownerId)
    await confirmUpload({ ownerId, mediaId, now: NOW })
    return pathOf(key)
  }

  it('serves repeat requests from the cache without counting them against the limit', async () => {
    const path = await servedImage('cache-media@example.com')
    const cache = await caches.open(`media-test-${crypto.randomUUID()}`)
    const limiter = countingLimiter(true)
    const request = () => new Request(`http://localhost/api/media/${path}`)
    const input = { ip: '203.0.113.7', limiter, cache }

    const first = await servePublicMedia(request(), path, input)
    expect(first.status).toBe(200)
    const second = await servePublicMedia(request(), path, input)
    expect(second.status).toBe(200)
    expect((await second.arrayBuffer()).byteLength).toBe(1000)
    expect(limiter.calls).toBe(1)
    // Browsers still get the immutable copy on a hit (ADR 0014).
    expect(second.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    // The edge copy expires within a day, so a deleted file does not linger there.
    expect((await cache.match(request()))?.headers.get('cache-control')).toBe(
      'public, max-age=86400',
    )
  })

  it('answers 429 on a cache miss over the limit, and never caches range requests', async () => {
    const path = await servedImage('cache-media-batas@example.com')
    const cache = await caches.open(`media-test-${crypto.randomUUID()}`)
    const refused = await servePublicMedia(
      new Request(`http://localhost/api/media/${path}`),
      path,
      {
        ip: '203.0.113.8',
        limiter: countingLimiter(false),
        cache,
      },
    )
    expect(refused.status).toBe(429)
    expect(refused.headers.get('cache-control')).toBe('no-store')

    const ranged = new Request(`http://localhost/api/media/${path}`, {
      headers: { range: 'bytes=0-99' },
    })
    const partial = await servePublicMedia(ranged, path, {
      ip: '203.0.113.8',
      limiter: countingLimiter(true),
      cache,
    })
    expect(partial.status).toBe(206)
    expect(await cache.match(new Request(`http://localhost/api/media/${path}`))).toBeUndefined()
  })

  it('answers a range request from the stored file even when the full file is cached', async () => {
    const path = await servedImage('cache-media-range@example.com')
    const cache = await caches.open(`media-test-${crypto.randomUUID()}`)
    const limiter = countingLimiter(true)
    const input = { ip: '203.0.113.9', limiter, cache }
    const url = `http://localhost/api/media/${path}`
    expect((await servePublicMedia(new Request(url), path, input)).status).toBe(200)

    const ranged = await servePublicMedia(
      new Request(url, { headers: { range: 'bytes=0-99' } }),
      path,
      input,
    )
    expect(ranged.status).toBe(206)
    expect((await ranged.arrayBuffer()).byteLength).toBe(100)
    expect(limiter.calls).toBe(2)
  })

  it('never caches a refusal: unknown files stay 404 without an edge copy', async () => {
    const cache = await caches.open(`media-test-${crypto.randomUUID()}`)
    const path = `images/${'0'.repeat(32)}.webp`
    const request = new Request(`http://localhost/api/media/${path}`)
    const answer = await servePublicMedia(request, path, {
      ip: '203.0.113.10',
      limiter: countingLimiter(true),
      cache,
    })
    expect(answer.status).toBe(404)
    expect(await cache.match(request)).toBeUndefined()
  })
})

describe('attacks on the upload URL and the upload window', () => {
  it('never serves an object replaced after confirmation (reusing the upload URL)', async () => {
    const { ownerId } = await customerWithInvitation('timpa@example.com')
    const { mediaId, key } = await uploadImage(ownerId)
    await confirmUpload({ ownerId, mediaId, now: NOW })

    await env.MEDIA.put(key, fileOf(PNG, 5000))
    const url = `http://localhost/api/media/${pathOf(key)}`

    expect((await serveMedia(new Request(url), pathOf(key))).status).toBe(404)
    // Also not as a part of the file.
    const part = await serveMedia(
      new Request(url, { headers: { range: 'bytes=0-9' } }),
      pathOf(key),
    )
    expect(part.status).toBe(404)
  })

  it('refuses to confirm an expired upload and removes it', async () => {
    const { ownerId } = await customerWithInvitation('kedaluwarsa@example.com')
    const { mediaId, key } = await uploadImage(ownerId)
    const later = new Date(NOW.getTime() + STALE_PENDING_MS + 1)

    await expect(confirmUpload({ ownerId, mediaId, now: later })).rejects.toMatchObject({
      code: 'upload_expired',
    })
    expect(await env.MEDIA.head(key)).toBeNull()
  })

  it('also removes abandoned uploads when the customer opens their media', async () => {
    const { ownerId } = await customerWithInvitation('buka-media@example.com')
    const abandoned = await uploadImage(ownerId)

    await listMedia({ ownerId, now: new Date(NOW.getTime() + STALE_PENDING_MS + 1) })

    expect(await getDb().select().from(media).where(eq(media.id, abandoned.mediaId))).toHaveLength(
      0,
    )
    expect(await env.MEDIA.head(abandoned.key)).toBeNull()
  })

  it('serves suffix and open-ended ranges, and never a 206 for the whole file', async () => {
    const { ownerId } = await customerWithInvitation('rentang@example.com')
    const { mediaId, key } = await uploadImage(ownerId, JPEG, 1000)
    await confirmUpload({ ownerId, mediaId, now: NOW })
    const get = (range: string) =>
      serveMedia(
        new Request(`http://localhost/api/media/${pathOf(key)}`, { headers: { range } }),
        pathOf(key),
      )

    for (const [range, contentRange, length] of [
      ['bytes=-100', 'bytes 900-999/1000', 100],
      ['bytes=100-', 'bytes 100-999/1000', 900],
      ['Bytes=0-9', 'bytes 0-9/1000', 10],
    ] as const) {
      const part = await get(range)
      expect(part.status).toBe(206)
      expect(part.headers.get('content-range')).toBe(contentRange)
      expect(part.headers.get('content-length')).toBe(String(length))
      expect((await part.arrayBuffer()).byteLength).toBe(length)
    }
    const whole = await get('bytes=0-')
    expect(whole.status).toBe(200)
    const impossible = await get('bytes=5000-6000')
    expect(impossible.status).toBe(416)
    expect(impossible.headers.get('content-range')).toBe('bytes */1000')
    // Several ranges or nonsense: the whole file.
    expect((await get('bytes=0-1,5-6')).status).toBe(200)
    expect((await get('potongan')).status).toBe(200)
  })
})

describe('parseByteRange', () => {
  it.each([
    ['bytes=0-99', { offset: 0, length: 100 }],
    ['bytes=900-', { offset: 900, length: 100 }],
    ['bytes=-100', { offset: 900, length: 100 }],
    ['bytes=-5000', { offset: 0, length: 1000 }],
    ['bytes=990-5000', { offset: 990, length: 10 }],
    ['bytes=1000-', 'unsatisfiable'],
    ['bytes=-0', 'unsatisfiable'],
    ['bytes=50-10', 'full'],
    ['bytes=0-1,5-6', 'full'],
    ['items=0-1', 'full'],
    [null, 'full'],
  ] as const)('%s on a 1000-byte file', (header, expected) => {
    expect(parseByteRange(header, 1000)).toEqual(expected)
  })
})

describe('readR2SigningConfig', () => {
  const valid = {
    R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
    R2_ACCESS_KEY_ID: 'key-id',
    R2_SECRET_ACCESS_KEY: 'secret',
    R2_BUCKET_NAME: 'temukala-media-dev',
  }

  it('accepts a complete configuration', () => {
    expect(readR2SigningConfig(valid)).toMatchObject({ accountId: valid.R2_ACCOUNT_ID })
  })

  it.each([
    [
      'an endpoint URL as account id',
      { R2_ACCOUNT_ID: 'https://0123.r2.cloudflarestorage.com' },
      'R2_ACCOUNT_ID',
    ],
    ['a missing account id', { R2_ACCOUNT_ID: undefined }, 'R2_ACCOUNT_ID'],
    ['a missing access key id', { R2_ACCESS_KEY_ID: '' }, 'R2_ACCESS_KEY_ID is missing'],
    ['a missing bucket', { R2_BUCKET_NAME: ' ' }, 'R2_BUCKET_NAME is missing'],
  ])('refuses %s with a message naming the variable', (_label, change, message) => {
    expect(() => readR2SigningConfig({ ...valid, ...change })).toThrow(message)
  })
})

describe('bucket layout', () => {
  it('stores photos under media/images/ and music under media/audio/, with random names', async () => {
    const { ownerId } = await customerWithInvitation('tata-letak@example.com')
    const photo = await requestUpload({ ownerId, upload: image(), now: NOW })
    const music = await requestUpload({
      ownerId,
      upload: { kind: 'audio', mime: 'audio/mpeg', size: 1000, rightsConfirmed: true },
      now: NOW,
    })
    const keys = await getDb().select({ id: media.id, key: media.key }).from(media)
    const keyOf = (id: string) => keys.find((row) => row.id === id)?.key

    expect(keyOf(photo.mediaId)).toMatch(/^media\/images\/[0-9a-f]{32}\.jpg$/)
    expect(keyOf(music.mediaId)).toMatch(/^media\/audio\/[0-9a-f]{32}\.mp3$/)
  })
})
