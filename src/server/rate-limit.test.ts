import { describe, expect, it } from 'vitest'
import { checkPublicReadRateLimit, rateLimitIpKey } from './rate-limit'

describe('rate-limit address key', () => {
  it('counts IPv4 per address and IPv6 per /64, however it is written', () => {
    expect(rateLimitIpKey('203.0.113.7')).toBe('ip:203.0.113.7')
    expect(rateLimitIpKey('::ffff:203.0.113.7')).toBe('ip:203.0.113.7')
    expect(rateLimitIpKey(null)).toBe('ip:unknown')
    const sameNetwork = [
      '2001:db8:abcd:12::1',
      '2001:0db8:abcd:0012:ffff:ffff:ffff:ffff',
      '2001:DB8:ABCD:12:1:2:3:4',
    ].map(rateLimitIpKey)
    expect(new Set(sameNetwork)).toEqual(new Set(['ip6:2001:db8:abcd:12::/64']))
    expect(rateLimitIpKey('2001:db8:abcd:13::1')).not.toBe(sameNetwork[0])
    expect(rateLimitIpKey('2001:db8::1')).toBe('ip6:2001:db8:0:0::/64')
  })
})

describe('public read rate limit (D12)', () => {
  function limiter(allowed: boolean) {
    const keys: string[] = []
    return {
      keys,
      limit: async ({ key }: { key: string }) => {
        keys.push(key)
        return { success: allowed }
      },
    }
  }

  it('counts per client address (IPv6 per /64) and answers whether the read may go on', async () => {
    const open = limiter(true)
    expect(
      await checkPublicReadRateLimit({ ip: '2001:db8:abcd:12::1', scope: 'page', limiter: open }),
    ).toBe(true)
    expect(open.keys).toEqual(['read:page:ip6:2001:db8:abcd:12::/64'])

    const full = limiter(false)
    expect(
      await checkPublicReadRateLimit({ ip: '203.0.113.7', scope: 'wishes', limiter: full }),
    ).toBe(false)
    // The wish list has its own counter: opening a page counts once per counter.
    expect(full.keys).toEqual(['read:wishes:ip:203.0.113.7'])
  })
})
