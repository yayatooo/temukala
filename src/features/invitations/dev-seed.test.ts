import { describe, expect, it } from 'vitest'
import { seedDevUsers } from '@/features/auth/dev-seed'
import { DEV_INVITATIONS, seedDevInvitations } from './dev-seed'
import { getPublicInvitationBySlug } from './invitations.service'

const NOW = new Date('2026-12-10T03:00:00Z')

describe('dev invitation seed', () => {
  it('creates one sample per public state and can be run again', async () => {
    await seedDevUsers()
    await seedDevInvitations(NOW)
    await seedDevInvitations(NOW)

    const states = await Promise.all(
      DEV_INVITATIONS.map(async ({ slug }) => [
        slug,
        (await getPublicInvitationBySlug(slug, NOW)).state,
      ]),
    )
    expect(Object.fromEntries(states)).toEqual({
      'anin-adit': 'available',
      'contoh-draf': 'unavailable',
      'contoh-ditangguhkan': 'unavailable',
      'contoh-berakhir': 'ended',
    })
  })
})
