// Admin-only server functions (M5). Every handler starts with requireAdmin; the guard test in
// customers.fn.test.ts fails if one does not.
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import {
  InvitationError,
  setInvitationAccess,
  setInvitationSuspended,
} from '@/features/invitations/invitations.service'
import { requireAdmin } from '@/server/auth-guard'
import {
  createCustomerSchema,
  customerIdSchema,
  customerSearchSchema,
  renameCustomerSchema,
  setCustomerSuspendedSchema,
  setInvitationAccessSchema,
  setInvitationSuspendedSchema,
} from './customers.schema'
import {
  accessEndsOnToDate,
  CustomerError,
  createAccessLink,
  createCustomerWithInvitation,
  getAdminOverview,
  getCustomer,
  listCustomers,
  renameCustomer,
  setCustomerSuspended,
} from './customers.service'

type ActionError = { ok: false; code: CustomerError['code'] | InvitationError['code'] }

/** Expected refusals become a typed result the UI can show; anything else stays an error. */
async function runAction<T extends object>(
  action: () => Promise<T>,
): Promise<({ ok: true } & T) | ActionError> {
  try {
    return { ok: true, ...(await action()) }
  } catch (error) {
    if (error instanceof CustomerError || error instanceof InvitationError) {
      return { ok: false, code: error.code }
    }
    throw error
  }
}

export const getAdminOverviewFn = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAdmin(getRequestHeaders())
  return getAdminOverview(new Date())
})

export const listCustomersFn = createServerFn({ method: 'GET' })
  .validator(customerSearchSchema)
  .handler(async ({ data }) => {
    await requireAdmin(getRequestHeaders())
    return listCustomers({ search: data.q, now: new Date() })
  })

/** Null when the id is not a customer (unknown, or an admin account). */
export const getCustomerFn = createServerFn({ method: 'GET' })
  .validator(customerIdSchema)
  .handler(async ({ data }) => {
    await requireAdmin(getRequestHeaders())
    try {
      return await getCustomer({ customerId: data.customerId, now: new Date() })
    } catch (error) {
      if (error instanceof CustomerError && error.code === 'not_found') return null
      throw error
    }
  })

export const createCustomerFn = createServerFn({ method: 'POST' })
  .validator(createCustomerSchema)
  .handler(async ({ data }) => {
    const admin = await requireAdmin(getRequestHeaders())
    return runAction(() =>
      createCustomerWithInvitation({
        ...data,
        actor: { type: 'user', userId: admin.id },
        now: new Date(),
      }),
    )
  })

export const renameCustomerFn = createServerFn({ method: 'POST' })
  .validator(renameCustomerSchema)
  .handler(async ({ data }) => {
    const admin = await requireAdmin(getRequestHeaders())
    return runAction(async () => {
      await renameCustomer({ ...data, actor: { type: 'user', userId: admin.id } })
      return {}
    })
  })

export const setCustomerSuspendedFn = createServerFn({ method: 'POST' })
  .validator(setCustomerSuspendedSchema)
  .handler(async ({ data }) => {
    const admin = await requireAdmin(getRequestHeaders())
    return runAction(async () => {
      await setCustomerSuspended({ ...data, actor: { type: 'user', userId: admin.id } })
      return {}
    })
  })

/** Returns the link once; it is never stored in readable form or written to the audit log. */
export const createAccessLinkFn = createServerFn({ method: 'POST' })
  .validator(customerIdSchema)
  .handler(async ({ data }) => {
    const admin = await requireAdmin(getRequestHeaders())
    return runAction(() =>
      createAccessLink({
        customerId: data.customerId,
        actor: { type: 'user', userId: admin.id },
        now: new Date(),
      }),
    )
  })

export const setInvitationSuspendedFn = createServerFn({ method: 'POST' })
  .validator(setInvitationSuspendedSchema)
  .handler(async ({ data }) => {
    const admin = await requireAdmin(getRequestHeaders())
    return runAction(async () => {
      await setInvitationSuspended({
        ...data,
        actor: { type: 'user', userId: admin.id },
        now: new Date(),
      })
      return {}
    })
  })

export const setInvitationAccessFn = createServerFn({ method: 'POST' })
  .validator(setInvitationAccessSchema)
  .handler(async ({ data }) => {
    const admin = await requireAdmin(getRequestHeaders())
    return runAction(async () => {
      await setInvitationAccess({
        invitationId: data.invitationId,
        expiresAt: accessEndsOnToDate(data.accessEndsOn, new Date()),
        actor: { type: 'user', userId: admin.id },
      })
      return {}
    })
  })
