import { useForm } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { ExternalLink, KeyRound, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmActionError, ConfirmDialog } from '@/shared/components/confirm-dialog'
import { FormField } from '@/shared/components/form-field'
import { focusFirstInvalidField } from '@/shared/lib/focus-first-invalid-field'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { findTheme } from '@/themes/registry'
import {
  createAccessLinkFn,
  deleteInvitationDataFn,
  renameCustomerFn,
  setCustomerSuspendedFn,
  setInvitationAccessFn,
  setInvitationSuspendedFn,
} from '../customers.fn'
import { renameCustomerSchema, setInvitationAccessSchema } from '../customers.schema'
import { AccessDateInput } from './access-date-input'
import {
  ACTION_ERRORS,
  type AdminActionErrorCode,
  CUSTOMER_STATUS,
  type Customer,
  type CustomerInvitation,
  formatAccess,
  formatDate,
  formatDateTime,
  INVITATION_STATE,
  UNEXPECTED_ERROR,
} from './customer-labels'
import { OneTimeLink } from './one-time-link'

type ActionResult = { ok: true } | { ok: false; code: AdminActionErrorCode }

/** For ConfirmDialog: throwing keeps the dialog open with its error message. */
function assertOk(result: ActionResult) {
  if (!result.ok) throw new Error(result.code)
}

// Suspending can be undone, so it is not a solid red (delete-only) button.
const SUSPEND_BUTTON = 'text-destructive hover:bg-destructive/10 hover:text-destructive'

export function CustomerDetail({ customer }: { customer: Customer }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <AccountCard customer={customer} />
      {customer.invitation ? (
        <InvitationCard invitation={customer.invitation} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Undangan</h2>
            </CardTitle>
            <CardDescription>Customer ini belum memiliki undangan.</CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}

function AccountCard({ customer }: { customer: Customer }) {
  const router = useRouter()
  const suspended = customer.status === 'suspended'

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>
            <h2>Akun</h2>
          </CardTitle>
          <Badge variant={CUSTOMER_STATUS[customer.status].tone}>
            {CUSTOMER_STATUS[customer.status].label}
          </Badge>
        </div>
        <CardDescription>Terdaftar {formatDate(customer.createdAt)}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <AccessLinkSection customer={customer} />
        <RenameForm customer={customer} />
        <div className="border-t pt-4">
          <ConfirmDialog
            trigger={
              <Button
                type="button"
                variant="outline"
                className={suspended ? undefined : SUSPEND_BUTTON}
              >
                {suspended ? 'Aktifkan akun' : 'Tangguhkan akun'}
              </Button>
            }
            title={suspended ? 'Aktifkan akun ini?' : 'Tangguhkan akun ini?'}
            description={
              suspended
                ? `${customer.name} dapat masuk lagi dan undangannya tampil kembali sesuai statusnya.`
                : `${customer.name} langsung keluar dari semua perangkat, tidak dapat masuk, dan undangannya tidak tampil untuk tamu.`
            }
            confirmLabel={suspended ? 'Aktifkan' : 'Tangguhkan'}
            tone={suspended ? 'default' : 'destructive'}
            onConfirm={async () => {
              assertOk(
                await setCustomerSuspendedFn({
                  data: { customerId: customer.id, suspended: !suspended },
                }),
              )
              await router.invalidate()
              toast.success(suspended ? 'Akun berhasil diaktifkan.' : 'Akun berhasil ditangguhkan.')
            }}
          />
        </div>
      </CardContent>
    </Card>
  )
}

function AccessLinkSection({ customer }: { customer: Customer }) {
  const [link, setLink] = useState<{ url: string; expiresAt: Date; purpose: string } | null>(null)
  const [creating, setCreating] = useState(false)
  const invited = customer.status === 'invited'

  async function createLink() {
    if (creating) return
    setCreating(true)
    try {
      const result = await createAccessLinkFn({ data: { customerId: customer.id } })
      if (result.ok) setLink(result)
      else toast.error(ACTION_ERRORS[result.code])
    } catch {
      toast.error(UNEXPECTED_ERROR)
    } finally {
      setCreating(false)
    }
  }

  if (link) {
    return (
      <OneTimeLink
        label={link.purpose === 'invite' ? 'Tautan aktivasi' : 'Tautan atur ulang kata sandi'}
        url={link.url}
        expiresAt={link.expiresAt}
      />
    )
  }
  if (customer.status === 'suspended') {
    return (
      <p className="text-sm text-muted-foreground">
        Aktifkan akun dulu untuk membuat tautan masuk.
      </p>
    )
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {invited
          ? 'Customer belum mengatur kata sandi. Buat tautan aktivasi baru jika tautan sebelumnya hilang atau kedaluwarsa.'
          : 'Buat tautan atur ulang kata sandi jika customer lupa kata sandi. Tautan lama otomatis tidak berlaku.'}
      </p>
      <Button type="button" variant="outline" onClick={createLink} aria-disabled={creating}>
        {creating ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
        {invited ? 'Buat tautan aktivasi' : 'Buat tautan atur ulang'}
      </Button>
    </div>
  )
}

function RenameForm({ customer }: { customer: Customer }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { customerId: customer.id, name: customer.name },
    validators: { onBlur: renameCustomerSchema, onSubmit: renameCustomerSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        const result = await renameCustomerFn({ data: value })
        if (!result.ok) {
          setFormError(ACTION_ERRORS[result.code])
          return
        }
        await router.invalidate()
        toast.success('Nama berhasil disimpan.')
      } catch {
        setFormError(UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault()
        if (form.state.isSubmitting) return
        const formElement = event.currentTarget
        await form.handleSubmit()
        focusFirstInvalidField(formElement)
      }}
    >
      <form.Field name="name">
        {(field) => (
          <FormField
            field={field}
            label="Nama customer"
            description="Email tidak dapat diubah karena ikut mengamankan kata sandi customer."
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </FormField>
        )}
      </form.Field>
      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" variant="outline" aria-disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Simpan nama
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}

function InvitationCard({ invitation }: { invitation: CustomerInvitation }) {
  const router = useRouter()
  const state = INVITATION_STATE[invitation.state]
  const themeName = findTheme(invitation.themeId)?.name ?? invitation.themeId

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>
            <h2>Undangan</h2>
          </CardTitle>
          <Badge variant={state.tone}>{state.label}</Badge>
        </div>
        <CardDescription>{state.hint}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Alamat</dt>
          <dd className="min-w-0">
            <a
              href={`/${invitation.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 font-mono underline-offset-4 hover:underline"
            >
              <span className="truncate">/{invitation.slug}</span>
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">(buka di tab baru)</span>
            </a>
          </dd>
          <dt className="text-muted-foreground">Tema</dt>
          <dd>{themeName}</dd>
          <dt className="text-muted-foreground">Diterbitkan</dt>
          <dd>
            {invitation.publishedAt ? formatDateTime(invitation.publishedAt) : 'Belum pernah'}
          </dd>
          <dt className="text-muted-foreground">Akses pilot</dt>
          <dd>
            {formatAccess(invitation.accessEndsOn)}
            {invitation.activatedAt ? (
              <span className="text-muted-foreground">
                {' '}
                · aktif sejak {formatDate(invitation.activatedAt)}
              </span>
            ) : null}
          </dd>
        </dl>
        <AccessForm invitation={invitation} />
        <div className="space-y-4 border-t pt-4">
          <h3 className="text-sm font-medium text-destructive">Tindakan berbahaya</h3>
          <ConfirmDialog
            trigger={
              <Button
                type="button"
                variant="outline"
                className={invitation.suspended ? undefined : SUSPEND_BUTTON}
              >
                {invitation.suspended ? 'Aktifkan undangan' : 'Tangguhkan undangan'}
              </Button>
            }
            title={invitation.suspended ? 'Aktifkan undangan ini?' : 'Tangguhkan undangan ini?'}
            description={
              invitation.suspended
                ? 'Undangan tampil kembali untuk tamu jika sudah diterbitkan dan masih berlaku.'
                : 'Tamu langsung tidak dapat membuka undangan. Akun customer tetap aktif.'
            }
            confirmLabel={invitation.suspended ? 'Aktifkan' : 'Tangguhkan'}
            tone={invitation.suspended ? 'default' : 'destructive'}
            onConfirm={async () => {
              assertOk(
                await setInvitationSuspendedFn({
                  data: { invitationId: invitation.id, suspended: !invitation.suspended },
                }),
              )
              await router.invalidate()
              toast.success(
                invitation.suspended
                  ? 'Undangan berhasil diaktifkan.'
                  : 'Undangan berhasil ditangguhkan.',
              )
            }}
          />
          <DeleteInvitationData invitation={invitation} />
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * D11: on the customer's request, deletes guests, RSVPs, wishes, media and content. Typing the
 * address confirms it; the server checks it again.
 */
function DeleteInvitationData({ invitation }: { invitation: CustomerInvitation }) {
  const router = useRouter()
  const [typed, setTyped] = useState('')
  const matches = typed.trim() === invitation.slug
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        Atas permintaan customer: hapus semua tamu, RSVP, ucapan, media, dan isi undangan. Akun dan
        alamat undangan tetap ada.
      </p>
      <ConfirmDialog
        trigger={
          // Outline like "Tangguhkan": solid red only on the final confirm inside the dialog.
          <Button type="button" variant="outline" className={SUSPEND_BUTTON}>
            Hapus data undangan
          </Button>
        }
        title="Hapus semua data undangan ini?"
        description="Tamu, RSVP, ucapan, foto, musik, dan isi undangan dihapus permanen dan tidak bisa dikembalikan. Undangan menjadi draf kosong dan tidak tampil untuk tamu. Salinan foto dan musik di cache bisa bertahan hingga 1 hari."
        confirmLabel="Hapus permanen"
        tone="destructive"
        confirmDisabled={!matches}
        onOpenChange={(open) => {
          if (!open) setTyped('')
        }}
        onConfirm={async () => {
          const result = await deleteInvitationDataFn({
            data: { invitationId: invitation.id, confirmSlug: typed },
          })
          // A refusal (e.g. the typed address) is shown as its reason, not a generic error.
          if (!result.ok) throw new ConfirmActionError(ACTION_ERRORS[result.code])
          await router.invalidate()
          toast.success('Data undangan berhasil dihapus.')
        }}
      >
        <div className="space-y-2">
          <Label htmlFor={`hapus-${invitation.id}`}>
            Ketik <span className="font-mono">{invitation.slug}</span> untuk mengonfirmasi
          </Label>
          <Input
            id={`hapus-${invitation.id}`}
            value={typed}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => setTyped(event.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  )
}

function AccessForm({ invitation }: { invitation: CustomerInvitation }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { invitationId: invitation.id, accessEndsOn: invitation.accessEndsOn },
    validators: { onSubmit: setInvitationAccessSchema },
    onSubmit: async ({ value, formApi }) => {
      setFormError(null)
      try {
        const result = await setInvitationAccessFn({ data: value })
        if (result.ok) {
          await router.invalidate()
          toast.success('Masa akses berhasil disimpan.')
          return
        }
        if (result.code !== 'access_date_past') {
          setFormError(ACTION_ERRORS[result.code])
          return
        }
        formApi.setFieldMeta('accessEndsOn', (meta) => ({
          ...meta,
          isTouched: true,
          errorMap: { ...meta.errorMap, onSubmit: ACTION_ERRORS[result.code] },
        }))
      } catch {
        setFormError(UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault()
        if (form.state.isSubmitting) return
        const formElement = event.currentTarget
        await form.handleSubmit()
        focusFirstInvalidField(formElement)
      }}
    >
      <form.Field name="accessEndsOn">
        {(field) => (
          <FormField
            field={field}
            label="Akses pilot sampai"
            description="Termasuk tanggal tersebut (WIB)."
          >
            {(control) => (
              <AccessDateInput
                control={control}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </FormField>
        )}
      </form.Field>
      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" variant="outline" aria-disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Simpan masa akses
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
