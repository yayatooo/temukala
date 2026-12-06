import { useForm } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { ExternalLink, KeyRound, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { FormField } from '@/shared/components/form-field'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { findTheme } from '@/themes/registry'
import {
  createAccessLinkFn,
  renameCustomerFn,
  setCustomerSuspendedFn,
  setInvitationAccessFn,
  setInvitationSuspendedFn,
} from '../customers.fn'
import { renameCustomerSchema, setInvitationAccessSchema } from '../customers.schema'
import {
  ACTION_ERRORS,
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

type ActionResult = { ok: true } | { ok: false; code: keyof typeof ACTION_ERRORS }

/** For ConfirmDialog: throwing keeps the dialog open with its error message. */
function assertOk(result: ActionResult) {
  if (!result.ok) throw new Error(result.code)
}

export function CustomerDetail({ customer }: { customer: Customer }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <AccountCard customer={customer} />
      {customer.invitation ? (
        <InvitationCard invitation={customer.invitation} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Undangan</CardTitle>
            <CardDescription>Customer ini belum memiliki undangan.</CardDescription>
          </CardHeader>
        </Card>
      )}
      <ProfileCard customer={customer} />
    </div>
  )
}

function AccountCard({ customer }: { customer: Customer }) {
  const router = useRouter()
  const [link, setLink] = useState<{ url: string; expiresAt: Date; purpose: string } | null>(null)
  const [creatingLink, setCreatingLink] = useState(false)
  const suspended = customer.status === 'suspended'

  async function createLink() {
    if (creatingLink) return
    setCreatingLink(true)
    try {
      const result = await createAccessLinkFn({ data: { customerId: customer.id } })
      if (result.ok) setLink(result)
      else toast.error(ACTION_ERRORS[result.code])
    } catch {
      toast.error(UNEXPECTED_ERROR)
    } finally {
      setCreatingLink(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Akun</CardTitle>
          <Badge variant={CUSTOMER_STATUS[customer.status].tone}>
            {CUSTOMER_STATUS[customer.status].label}
          </Badge>
        </div>
        <CardDescription>
          {customer.email} · terdaftar {formatDate(customer.createdAt)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {customer.status === 'invited'
              ? 'Customer belum mengatur kata sandi. Buat link aktivasi baru jika link sebelumnya hilang atau kedaluwarsa.'
              : 'Buat link atur ulang kata sandi jika customer lupa kata sandi. Link lama otomatis tidak berlaku.'}
          </p>
          {link ? (
            <OneTimeLink
              label={link.purpose === 'invite' ? 'Link aktivasi' : 'Link atur ulang kata sandi'}
              url={link.url}
              expiresAt={link.expiresAt}
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={createLink}
              aria-disabled={creatingLink || suspended}
              disabled={suspended}
            >
              {creatingLink ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <KeyRound aria-hidden="true" />
              )}
              {customer.status === 'invited' ? 'Buat link aktivasi' : 'Buat link atur ulang'}
            </Button>
          )}
        </div>
        <ConfirmDialog
          trigger={
            <Button type="button" variant={suspended ? 'outline' : 'destructive'}>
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
            toast.success(suspended ? 'Akun diaktifkan.' : 'Akun ditangguhkan.')
          }}
        />
      </CardContent>
    </Card>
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
          <CardTitle>Undangan</CardTitle>
          <Badge variant={state.tone}>{state.label}</Badge>
        </div>
        <CardDescription>{state.hint}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Alamat</dt>
          <dd>
            <a
              href={`/${invitation.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono underline-offset-4 hover:underline"
            >
              /{invitation.slug}
              <ExternalLink className="size-3.5" aria-hidden="true" />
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
        <ConfirmDialog
          trigger={
            <Button type="button" variant={invitation.suspended ? 'outline' : 'destructive'}>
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
            toast.success(invitation.suspended ? 'Undangan diaktifkan.' : 'Undangan ditangguhkan.')
          }}
        />
      </CardContent>
    </Card>
  )
}

function AccessForm({ invitation }: { invitation: CustomerInvitation }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { invitationId: invitation.id, accessEndsOn: invitation.accessEndsOn },
    validators: { onSubmit: setInvitationAccessSchema },
    onSubmit: async ({ value }) => {
      setFormError(null)
      try {
        const result = await setInvitationAccessFn({ data: value })
        if (!result.ok) {
          setFormError(ACTION_ERRORS[result.code])
          return
        }
        await router.invalidate()
        toast.success('Masa akses disimpan.')
      } catch {
        setFormError(UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.state.isSubmitting) void form.handleSubmit()
      }}
    >
      <form.Field name="accessEndsOn">
        {(field) => (
          <FormField
            field={field}
            label="Ubah akses pilot sampai"
            description="Termasuk tanggal tersebut (WIB). Kosongkan jika tanpa batas."
          >
            {(control) => (
              <Input
                {...control}
                type="date"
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
            Simpan masa akses
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}

function ProfileCard({ customer }: { customer: Customer }) {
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
        toast.success('Nama disimpan.')
      } catch {
        setFormError(UNEXPECTED_ERROR)
      }
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profil</CardTitle>
        <CardDescription>
          Email tidak dapat diubah: email ikut mengamankan kata sandi customer.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!form.state.isSubmitting) void form.handleSubmit()
          }}
        >
          <form.Field name="name">
            {(field) => (
              <FormField field={field} label="Nama customer">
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
      </CardContent>
    </Card>
  )
}
