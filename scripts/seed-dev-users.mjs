// Seeds the local dev accounts through the running dev server (`bun run dev` first).
// Usage: bun run db:seed:local
import { readFileSync } from 'node:fs'

const BASE_URL = process.env.SEED_BASE_URL ?? 'http://localhost:3000'

function readDevVar(name) {
  const file = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8')
  const match = file.match(new RegExp(`^${name}="?([^"\\n]*)"?$`, 'm'))
  if (!match) throw new Error(`${name} is missing in .dev.vars (copy .dev.vars.example first)`)
  return match[1]
}

const token = readDevVar('ADMIN_SETUP_TOKEN')
let response
try {
  response = await fetch(`${BASE_URL}/api/dev/seed`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  })
} catch {
  console.error(`Cannot reach ${BASE_URL}. Start the dev server first: bun run dev`)
  process.exit(1)
}
if (!response.ok) {
  console.error(`Seeding failed: HTTP ${response.status} ${await response.text()}`)
  process.exit(1)
}

const { users, invitations, unfinishedCustomer } = await response.json()
console.log(`Dev accounts ready on ${BASE_URL}/login (local only):`)
console.table(users)
console.log('Sample invitations (open each URL and compare with "expected"):')
console.table(invitations.map((item) => ({ ...item, url: `${BASE_URL}${item.url}` })))
console.log('Unfinished onboarding (resume test):')
console.table([unfinishedCustomer])
