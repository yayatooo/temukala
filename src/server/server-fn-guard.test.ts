import { describe, expect, it } from 'vitest'

// Server functions cannot run outside a real request in this test pool, so the access rule is
// checked on the source: every server function starts its handler with requireAdmin or
// requireCustomer, unless it is deliberately public and listed below with its reason.
// (requireAdmin / requireCustomer themselves are tested in auth.service.test.ts.)
const PUBLIC_SERVER_FUNCTIONS: Record<string, string> = {
  getCurrentUser: 'returns the signed-in user or null; route guards use it',
  getPasswordLink: 'the single-use token in the link is the credential',
  getPublicInvitation:
    'guests have no account; rate-limited per address (D12), availability is the eligibility function',
  getSiteUrl: 'returns the public base URL (configuration) for marketing page metadata',
  submitRsvpFn:
    'the personal link key is the credential (ADR 0015); rate-limited, eligibility checked',
  submitWishFn: 'guests have no account; rate-limited by sender (ADR), eligibility, honeypot',
  listWishesFn:
    'visible wishes of an available invitation only; rate-limited per address (D12), eligibility checked',
}

const FN_FILES: Record<string, string> = import.meta.glob('/src/**/*.fn.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// Everything else in src: a server function there would escape the checks above.
const ALL_SOURCES: Record<string, string> = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const CREATE_SERVER_FN = ['createServer', 'Fn('].join('')

// Public functions that must hit their rate limiter before the business rule (ADRs 0016, 0017).
// The limiter itself is tested in the services; this proves the public path calls it: an
// awaited statement of its own (not behind a condition) before the action.
const RATE_LIMITED_FUNCTIONS: Record<
  string,
  {
    limiter: RegExp
    action: string
    /** The refusal that must sit between the limiter and the action. */
    refusal?: RegExp
  }
> = {
  submitRsvpFn: { limiter: /^\s*await checkRsvpRateLimit\(/m, action: 'submitRsvp(' },
  submitWishFn: {
    limiter: /^\s*const \{ bot \} = await checkWishRateLimit\(/m,
    action: 'submitWish(',
  },
  getPublicInvitation: {
    limiter: /^\s*const allowed = await checkPublicReadRateLimit\(/m,
    refusal: /^\s*if \(!allowed\) return /m,
    action: 'getPublicInvitationBySlug(',
  },
  listWishesFn: {
    limiter: /^\s*const allowed = await checkPublicReadRateLimit\(/m,
    refusal: /^\s*if \(!allowed\) return /m,
    action: 'listPublicWishes(',
  },
}

type ServerFunction = { file: string; name: string; firstStatement: string; handler: string }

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
        return { file, name, firstStatement: firstStatement ?? '', handler: body }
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

  it('sees every server function: none outside *.fn.ts, none it could not read', () => {
    const outside = Object.entries(ALL_SOURCES)
      // Tests only read server-function source; they never define one.
      .filter(([file]) => !file.endsWith('.fn.ts') && !file.endsWith('.test.ts'))
      .filter(([, source]) => source.includes(CREATE_SERVER_FN))
      .map(([file]) => file)
    expect(outside).toEqual([])
    for (const [file, source] of Object.entries(FN_FILES)) {
      const created = source.split(CREATE_SERVER_FN).length - 1
      expect(functions.filter((fn) => fn.file === file)).toHaveLength(created)
    }
  })

  it.each(Object.entries(RATE_LIMITED_FUNCTIONS))(
    '%s checks its rate limit before doing anything',
    (name, { limiter, action, refusal }) => {
      const handler = functions.find((candidate) => candidate.name === name)?.handler ?? ''
      const limiterAt = handler.search(limiter)
      expect(limiterAt).toBeGreaterThan(-1)
      expect(handler.indexOf(action)).toBeGreaterThan(limiterAt)
      // A limiter whose answer is ignored protects nothing.
      if (refusal) {
        const refusalAt = handler.search(refusal)
        expect(refusalAt).toBeGreaterThan(limiterAt)
        expect(handler.indexOf(action)).toBeGreaterThan(refusalAt)
      }
    },
  )

  it('lists only public functions that still exist', () => {
    const names = new Set(functions.map((fn) => fn.name))
    for (const name of Object.keys(PUBLIC_SERVER_FUNCTIONS)) expect(names.has(name)).toBe(true)
  })
})
