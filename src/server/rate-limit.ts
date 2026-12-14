// Rate-limit helpers shared by the public paths (RSVP, wishes, invitation pages, media).
// Server-only.

/** A Workers Rate Limiting binding (or a test double). */
export type RateLimiter = { limit: (options: { key: string }) => Promise<{ success: boolean }> }

/**
 * The rate-limit key for a client address. IPv6 is counted per /64: one connection usually
 * holds a whole /64, so counting single addresses would let one sender rotate endlessly.
 * IPv4 (also written as IPv4-mapped IPv6) is counted per address.
 */
export function rateLimitIpKey(ip: string | null) {
  if (!ip) return 'ip:unknown'
  const value = ip.trim().toLowerCase()
  if (!value.includes(':')) return `ip:${value}`
  // ::ffff:203.0.113.7 is an IPv4 client.
  const lastPart = value.slice(value.lastIndexOf(':') + 1)
  if (lastPart.includes('.')) return `ip:${lastPart}`
  const [head = '', tail] = value.split('::')
  const headParts = head ? head.split(':') : []
  const tailParts = tail ? tail.split(':') : []
  const zeros = Array<string>(Math.max(8 - headParts.length - tailParts.length, 0)).fill('0')
  const groups = [...headParts, ...zeros, ...tailParts]
  const prefix = groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, ''))
  return `ip6:${prefix.join(':')}::/64`
}

/**
 * Public reads (an invitation page, its wish list, its media files) per client address
 * (D12): pages stay uncached so ending or suspending an invitation applies at once, and this
 * keeps one source from draining the D1/R2 quotas. Generous on purpose: many guests can share
 * one mobile carrier address.
 */
export async function checkPublicReadRateLimit(input: {
  ip: string | null
  /** Each kind has its own budget, so one page open counts once for the page. */
  scope: 'page' | 'wishes' | 'media'
  limiter: RateLimiter
}) {
  const key = `read:${input.scope}:${rateLimitIpKey(input.ip)}`
  const { success } = await input.limiter.limit({ key })
  return success
}
