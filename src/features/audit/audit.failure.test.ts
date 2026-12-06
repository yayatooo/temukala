// Own file: breaks the audit table on purpose (D1 is isolated per test file).
import { env } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { createPasswordLink, findPasswordLinkEmail } from '@/features/auth/auth.service'
import { createUser, SYSTEM } from '@/features/auth/auth.test-helpers'

it('fails the request when the audit entry cannot be written (no unaudited link is handed out)', async () => {
  const user = await createUser('no-audit@example.com')
  await env.DB.exec('DROP TABLE audit_log')

  let url: string | undefined
  await expect(
    createPasswordLink({ userId: user.id, purpose: 'invite', actor: SYSTEM }).then((link) => {
      url = link.url
    }),
  ).rejects.toThrow(/audit_log/)
  expect(url).toBeUndefined()
  // The admin retries after the outage; the retry revokes whatever was half-created.
  expect(await findPasswordLinkEmail('unknown')).toBeNull()
})
