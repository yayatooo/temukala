// Role names shared by server code and UI (safe to import anywhere).
export const ROLES = { admin: 'admin', customer: 'customer' } as const
export type Role = (typeof ROLES)[keyof typeof ROLES]
