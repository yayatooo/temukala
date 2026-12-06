import { describe, expect, it } from 'vitest'
import auditFnSource from '@/features/audit/audit.fn.ts?raw'
import { onboard } from '@/features/auth/auth.test-helpers'
import { requireAdmin } from '@/server/auth-guard'
import customersFnSource from './customers.fn.ts?raw'

// Server functions cannot run outside a real request in this test pool, so this proves the
// admin boundary in two steps: (1) every admin server function starts its handler with
// requireAdmin, and (2) requireAdmin turns customers and anonymous callers away.
const ADMIN_FN_FILES = { 'customers.fn.ts': customersFnSource, 'audit.fn.ts': auditFnSource }

function handlerBodies(source: string) {
  return source
    .split('createServerFn(')
    .slice(1)
    .map((definition) => definition.slice(definition.indexOf('.handler(')))
}

describe('admin server functions', () => {
  it.each(Object.entries(ADMIN_FN_FILES))(
    '%s: every handler first calls requireAdmin',
    (_file, source) => {
      const bodies = handlerBodies(source)
      expect(bodies.length).toBeGreaterThan(0)
      for (const body of bodies) {
        const firstStatement = body
          .slice(body.indexOf('=> {') + '=> {'.length)
          .trim()
          .split('\n')[0]
        expect(firstStatement).toMatch(
          /^(const admin = )?await requireAdmin\(getRequestHeaders\(\)\)$/,
        )
      }
    },
  )

  it('requireAdmin refuses customers and anonymous requests', async () => {
    const customer = await onboard('bukan-admin@example.com')
    await expect(requireAdmin(customer.headers)).rejects.toMatchObject({ status: 403 })
    await expect(requireAdmin(new Headers())).rejects.toMatchObject({ status: 401 })
  })
})
