import { describe, expect, it } from 'vitest'
import { createUser } from '@/features/auth/auth.test-helpers'
import { createEmptyContent } from '@/features/content/content.schema'
import { invitation } from '@/features/invitations/invitations.table'
import { getDb } from './db'
import { getUniqueViolation, isForeignKeyViolation } from './db-errors'

// Real D1 errors (as wrapped by Drizzle), not hand-made ones: the helpers must read them.
async function errorOf(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('expected the database to refuse the write')
}

const insertInvitation = (id: string, ownerId: string, slug: string) =>
  getDb()
    .insert(invitation)
    .values({ id, ownerId, slug, themeId: 'classic', draftContent: createEmptyContent() })

describe('reading database constraint errors', () => {
  it('names the UNIQUE column that was violated', async () => {
    const owner = await createUser('pemilik-unik@example.com')
    const other = await createUser('pemilik-lain-unik@example.com')
    await insertInvitation('inv-1', owner.id, 'slug-unik')

    const sameSlug = await errorOf(() => insertInvitation('inv-2', other.id, 'slug-unik'))
    const sameOwner = await errorOf(() => insertInvitation('inv-3', owner.id, 'slug-lain'))
    expect(getUniqueViolation(sameSlug)).toBe('invitation.slug')
    expect(getUniqueViolation(sameOwner)).toBe('invitation.owner_id')
    expect(isForeignKeyViolation(sameSlug)).toBe(false)
  })

  it('recognises a missing referenced row', async () => {
    const missingOwner = await errorOf(() => insertInvitation('inv-4', 'tidak-ada', 'slug-yatim'))
    expect(isForeignKeyViolation(missingOwner)).toBe(true)
    expect(getUniqueViolation(missingOwner)).toBeNull()
  })
})
