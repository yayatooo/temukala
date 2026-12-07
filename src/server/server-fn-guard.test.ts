import { describe, expect, it } from 'vitest'

// Server functions cannot run outside a real request in this test pool, so the access rule is
// checked on the source: every server function starts its handler with requireAdmin or
// requireCustomer, unless it is deliberately public and listed below with its reason.
// (requireAdmin / requireCustomer themselves are tested in auth.service.test.ts.)
const PUBLIC_SERVER_FUNCTIONS: Record<string, string> = {
  getCurrentUser: 'returns the signed-in user or null; route guards use it',
  getPasswordLink: 'the single-use token in the link is the credential',
  getPublicInvitation: 'guests have no account; availability is the eligibility function',
}

const FN_FILES: Record<string, string> = import.meta.glob('/src/**/*.fn.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})

type ServerFunction = { file: string; name: string; firstStatement: string }

function serverFunctions(): ServerFunction[] {
  return Object.entries(FN_FILES).flatMap(([file, source]) =>
    source
      .split('export const ')
      .slice(1)
      .filter((part) => part.includes('createServerFn('))
      .map((part) => {
        const name = part.slice(0, part.indexOf(' '))
        const body = part.slice(part.indexOf('.handler('))
        const firstStatement = body
          .slice(body.indexOf('=> {') + '=> {'.length)
          .trim()
          .split('\n')[0]
          ?.trim()
        return { file, name, firstStatement: firstStatement ?? '' }
      }),
  )
}

const GUARD = /^(const \w+ = )?await require(Admin|Customer)\(getRequestHeaders\(\)\)$/

describe('server function access', () => {
  const functions = serverFunctions()

  it('finds the server functions', () => {
    expect(functions.length).toBeGreaterThan(20)
    expect(functions.map((fn) => fn.name)).toContain('saveDraftFn')
  })

  it.each(functions.map((fn) => [`${fn.file} › ${fn.name}`, fn] as const))(
    '%s checks the role first (or is deliberately public)',
    (_label, fn) => {
      if (fn.name in PUBLIC_SERVER_FUNCTIONS) return
      expect(fn.firstStatement).toMatch(GUARD)
    },
  )

  it('lists only public functions that still exist', () => {
    const names = new Set(functions.map((fn) => fn.name))
    for (const name of Object.keys(PUBLIC_SERVER_FUNCTIONS)) expect(names.has(name)).toBe(true)
  })
})
