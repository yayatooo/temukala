// Own file: needs a database with no admin yet (D1 is isolated per test file).
import { expect, it, vi } from 'vitest'
import { ROLES } from '@/server/auth'
import { requireAdmin } from '@/server/auth-guard'
import { bootstrapFirstAdmin, FirstAdminExistsError } from './auth.service'
import { SCRYPT_TEST_TIMEOUT_MS, setPassword, signIn, tokenFrom } from './auth.test-helpers'

// Runs real scrypt (see SCRYPT_TEST_TIMEOUT_MS).
vi.setConfig({ testTimeout: SCRYPT_TEST_TIMEOUT_MS })

it('creates the first admin with an invite link, then refuses a second one', async () => {
  const { url } = await bootstrapFirstAdmin({ email: 'yato@example.com', name: 'Yato' })
  await setPassword(tokenFrom(url), 'yato@example.com')
  await expect(requireAdmin(await signIn('yato@example.com'))).resolves.toMatchObject({
    role: ROLES.admin,
  })

  await expect(bootstrapFirstAdmin({ email: 'other@example.com', name: 'Other' })).rejects.toThrow(
    FirstAdminExistsError,
  )
})
