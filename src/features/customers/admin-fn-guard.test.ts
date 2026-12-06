import { describe, expect, it } from 'vitest'
import { onboard } from '@/features/auth/auth.test-helpers'
import { requireAdmin } from '@/server/auth-guard'

// Server functions cannot run outside a real request in this test pool, so this proves the
// admin boundary in two steps: (1) every admin server function starts its handler with
// requireAdmin, and (2) requireAdmin turns customers and anonymous callers away.
// Every server-function file that uses requireAdmin is admin-only: all its handlers must start
// with it. Found automatically, so a new admin file is checked without editing this test.
// Admin functions must use requireAdmin (not another guard name), or this test cannot see them.
const FN_FILES: Record<string, string> = import.meta.glob('/src/**/*.fn.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const ADMIN_FN_FILES = Object.entries(FN_FILES).filter(([, source]) =>
  source.includes('requireAdmin'),
)

function handlerBodies(source: string) {
  return source
    .split('createServerFn(')
    .slice(1)
    .map((definition) => definition.slice(definition.indexOf('.handler(')))
}

describe('admin server functions', () => {
  it('finds the admin server-function files', () => {
    expect(ADMIN_FN_FILES.map(([file]) => file)).toEqual(
      expect.arrayContaining([
        '/src/features/audit/audit.fn.ts',
        '/src/features/customers/customers.fn.ts',
      ]),
    )
  })

  it.each(ADMIN_FN_FILES)('%s: every handler first calls requireAdmin', (_file, source) => {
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
  })

  it('requireAdmin refuses customers and anonymous requests', async () => {
    const customer = await onboard('bukan-admin@example.com')
    await expect(requireAdmin(customer.headers)).rejects.toMatchObject({ status: 403 })
    await expect(requireAdmin(new Headers())).rejects.toMatchObject({ status: 401 })
  })
})
