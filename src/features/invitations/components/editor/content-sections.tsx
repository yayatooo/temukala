// The content sections of the editor (one TanStack Form, split with withForm).
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useId } from 'react'
import {
  CONTENT_LIMITS,
  EVENT_TIME_ZONES,
  type InvitationEvent,
  type OptionalSection,
} from '@/features/content/content.schema'
import { TIME_ZONE_LABEL } from '@/features/content/event-time'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Switch } from '@/shared/ui/switch'
import { editorFormOptions, withForm } from './editor-form'
import { EDITOR_SECTION_LABELS, type EditorSection, sectionAnchor } from './editor-labels'
import { ChosenPhoto, type LibraryItem, MediaPicker } from './media-picker'

type SectionProps = { library: LibraryItem[]; unsupported: OptionalSection[] }
const sectionProps: SectionProps = { library: [], unsupported: [] }

const urlOf = (library: LibraryItem[], mediaId: string) =>
  library.find((item) => item.id === mediaId)?.url

/** A collapsible section; content stays mounted so nothing typed is lost when closed. */
function SectionShell({
  section,
  description,
  badge,
  defaultOpen = false,
  children,
}: {
  section: EditorSection
  description: string
  badge?: ReactNode
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details
      id={sectionAnchor(section)}
      open={defaultOpen}
      className="group scroll-mt-28 rounded-xl bg-card ring-1 ring-foreground/10"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-foreground">{EDITOR_SECTION_LABELS[section]}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {badge}
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-4 border-t p-4">{children}</div>
    </details>
  )
}

function UnsupportedBadge({
  section,
  unsupported,
}: {
  section: OptionalSection
  unsupported: OptionalSection[]
}) {
  if (!unsupported.includes(section)) return null
  return <Badge variant="muted">Tidak tampil di tema ini</Badge>
}

/** The on/off switch of an optional section (content is kept when switched off). */
function SectionToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  )
}

function todayInJakarta() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

const newEvent = (): InvitationEvent => ({
  name: '',
  date: todayInJakarta(),
  startTime: '10:00',
  timeZone: 'Asia/Jakarta',
  venueName: '',
  address: '',
  mapUrl: '',
})

const TIME_ZONE_OPTIONS = EVENT_TIME_ZONES.map((zone) => ({
  value: zone,
  label: TIME_ZONE_LABEL[zone],
}))

export const CoverSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function CoverSection({ form, library }) {
    return (
      <SectionShell section="cover" description="Judul dan foto pembuka undangan." defaultOpen>
        <form.AppField name="cover.title">
          {(field) => <field.TextField label="Judul" placeholder="The Wedding of" />}
        </form.AppField>
        <form.Field name="cover.photo">
          {(field) => (
            <div className="space-y-2">
              <p className="text-sm font-medium">Foto sampul (opsional)</p>
              {field.state.value ? (
                <ChosenPhoto
                  url={urlOf(library, field.state.value.mediaId)}
                  label="foto sampul"
                  onRemove={() => field.handleChange(undefined)}
                />
              ) : null}
              <MediaPicker
                kind="image"
                library={library}
                selected={field.state.value ? [field.state.value.mediaId] : []}
                triggerLabel={field.state.value ? 'Ganti foto' : 'Pilih foto'}
                onConfirm={([mediaId]) => field.handleChange(mediaId ? { mediaId } : undefined)}
              />
            </div>
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const CoupleSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function CoupleSection({ form, library }) {
    return (
      <SectionShell
        section="couple"
        description="Nama, orang tua, dan foto kedua mempelai."
        defaultOpen
      >
        {([0, 1] as const).map((index) => (
          <fieldset key={index} className="space-y-4 rounded-lg border p-4">
            <legend className="px-1 text-sm font-semibold">Mempelai {index + 1}</legend>
            <form.AppField name={`couple.partners[${index}].fullName`}>
              {(field) => <field.TextField label="Nama lengkap" />}
            </form.AppField>
            <form.AppField name={`couple.partners[${index}].nickname`}>
              {(field) => <field.TextField label="Nama panggilan (opsional)" />}
            </form.AppField>
            <form.AppField name={`couple.partners[${index}].parents`}>
              {(field) => (
                <field.TextField
                  label="Orang tua (opsional)"
                  placeholder="Putri dari Bapak ... & Ibu ..."
                />
              )}
            </form.AppField>
            <form.AppField name={`couple.partners[${index}].bio`}>
              {(field) => <field.TextAreaField label="Bio singkat (opsional)" />}
            </form.AppField>
            <form.Field name={`couple.partners[${index}].photo`}>
              {(field) => (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Foto (opsional)</p>
                  {field.state.value ? (
                    <ChosenPhoto
                      url={urlOf(library, field.state.value.mediaId)}
                      label={`foto mempelai ${index + 1}`}
                      onRemove={() => field.handleChange(undefined)}
                    />
                  ) : null}
                  <MediaPicker
                    kind="image"
                    library={library}
                    selected={field.state.value ? [field.state.value.mediaId] : []}
                    triggerLabel={field.state.value ? 'Ganti foto' : 'Pilih foto'}
                    onConfirm={([mediaId]) => field.handleChange(mediaId ? { mediaId } : undefined)}
                  />
                </div>
              )}
            </form.Field>
          </fieldset>
        ))}
      </SectionShell>
    )
  },
})

export const EventsSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function EventsSection({ form }) {
    return (
      <SectionShell
        section="events"
        description={`Akad, resepsi, dan acara lain (maksimal ${CONTENT_LIMITS.events}).`}
        defaultOpen
      >
        <form.Field name="events" mode="array">
          {(events) => (
            <div className="space-y-4">
              {events.state.value.map((_, index) => (
                <fieldset
                  // biome-ignore lint/suspicious/noArrayIndexKey: events have no id; order is their identity
                  key={index}
                  className="space-y-4 rounded-lg border p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <legend className="text-sm font-semibold">Acara {index + 1}</legend>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => events.removeValue(index)}
                    >
                      <Trash2 aria-hidden="true" />
                      Hapus acara
                    </Button>
                  </div>
                  <form.AppField name={`events[${index}].name`}>
                    {(field) => <field.TextField label="Nama acara" placeholder="Akad Nikah" />}
                  </form.AppField>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <form.AppField name={`events[${index}].date`}>
                      {(field) => <field.TextField label="Tanggal" type="date" />}
                    </form.AppField>
                    <form.AppField name={`events[${index}].startTime`}>
                      {(field) => <field.TextField label="Mulai" type="time" />}
                    </form.AppField>
                    <form.AppField name={`events[${index}].endTime`}>
                      {(field) => <field.TextField label="Selesai (opsional)" type="time" />}
                    </form.AppField>
                  </div>
                  <form.AppField name={`events[${index}].timeZone`}>
                    {(field) => (
                      <field.SelectField label="Zona waktu" options={TIME_ZONE_OPTIONS} />
                    )}
                  </form.AppField>
                  <form.AppField name={`events[${index}].venueName`}>
                    {(field) => <field.TextField label="Nama tempat" />}
                  </form.AppField>
                  <form.AppField name={`events[${index}].address`}>
                    {(field) => <field.TextAreaField label="Alamat" rows={2} />}
                  </form.AppField>
                  <form.AppField name={`events[${index}].mapUrl`}>
                    {(field) => (
                      <field.TextField
                        label="Link Google Maps (opsional)"
                        type="url"
                        inputMode="url"
                        placeholder="https://maps.app.goo.gl/..."
                      />
                    )}
                  </form.AppField>
                </fieldset>
              ))}
              {events.state.value.length < CONTENT_LIMITS.events ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => events.pushValue(newEvent())}
                >
                  <Plus aria-hidden="true" />
                  Tambah acara
                </Button>
              ) : null}
            </div>
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const CountdownSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function CountdownSection({ form, unsupported }) {
    return (
      <SectionShell
        section="countdown"
        description="Hitung mundur menuju acara pertama."
        badge={<UnsupportedBadge section="countdown" unsupported={unsupported} />}
      >
        <form.Field name="countdown.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan hitung mundur"
            />
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const LoveStorySection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function LoveStorySection({ form, unsupported }) {
    return (
      <SectionShell
        section="loveStory"
        description={`Perjalanan cerita Anda (maksimal ${CONTENT_LIMITS.loveStoryItems}).`}
        badge={<UnsupportedBadge section="loveStory" unsupported={unsupported} />}
      >
        <form.Field name="loveStory.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan kisah cinta"
            />
          )}
        </form.Field>
        <form.Field name="loveStory.items" mode="array">
          {(items) => (
            <div className="space-y-4">
              {items.state.value.map((_, index) => (
                <fieldset
                  // biome-ignore lint/suspicious/noArrayIndexKey: story items have no id; order is their identity
                  key={index}
                  className="space-y-4 rounded-lg border p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <legend className="text-sm font-semibold">Cerita {index + 1}</legend>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => items.removeValue(index)}
                    >
                      <Trash2 aria-hidden="true" />
                      Hapus cerita
                    </Button>
                  </div>
                  <form.AppField name={`loveStory.items[${index}].date`}>
                    {(field) => (
                      <field.TextField label="Waktu (opsional)" placeholder="Juni 2019" />
                    )}
                  </form.AppField>
                  <form.AppField name={`loveStory.items[${index}].title`}>
                    {(field) => <field.TextField label="Judul" placeholder="Pertama bertemu" />}
                  </form.AppField>
                  <form.AppField name={`loveStory.items[${index}].story`}>
                    {(field) => <field.TextAreaField label="Cerita" rows={4} />}
                  </form.AppField>
                </fieldset>
              ))}
              {items.state.value.length < CONTENT_LIMITS.loveStoryItems ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => items.pushValue({ date: '', title: '', story: '' })}
                >
                  <Plus aria-hidden="true" />
                  Tambah cerita
                </Button>
              ) : null}
            </div>
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const GallerySection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function GallerySection({ form, library, unsupported }) {
    return (
      <SectionShell
        section="gallery"
        description={`Foto-foto pilihan (maksimal ${CONTENT_LIMITS.galleryPhotos}).`}
        badge={<UnsupportedBadge section="gallery" unsupported={unsupported} />}
      >
        <form.Field name="gallery.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan galeri"
            />
          )}
        </form.Field>
        <form.Field name="gallery.photos">
          {(field) => (
            <div className="space-y-3">
              {field.state.value.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {field.state.value.map((photo, index) => (
                    <li key={photo.mediaId}>
                      <ChosenPhoto
                        url={urlOf(library, photo.mediaId)}
                        label={`foto galeri ${index + 1}`}
                        onRemove={() =>
                          field.handleChange(
                            field.state.value.filter((item) => item.mediaId !== photo.mediaId),
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
              <MediaPicker
                kind="image"
                library={library}
                multiple
                max={CONTENT_LIMITS.galleryPhotos}
                selected={field.state.value.map((photo) => photo.mediaId)}
                triggerLabel="Pilih foto galeri"
                onConfirm={(ids) => field.handleChange(ids.map((mediaId) => ({ mediaId })))}
              />
            </div>
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const GiftSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function GiftSection({ form, unsupported }) {
    return (
      <SectionShell
        section="gift"
        description={`Amplop digital (maksimal ${CONTENT_LIMITS.giftAccounts} rekening).`}
        badge={<UnsupportedBadge section="gift" unsupported={unsupported} />}
      >
        <form.Field name="gift.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan hadiah"
            />
          )}
        </form.Field>
        <form.Field name="gift.accounts" mode="array">
          {(accounts) => (
            <div className="space-y-4">
              {accounts.state.value.map((_, index) => (
                <fieldset
                  // biome-ignore lint/suspicious/noArrayIndexKey: accounts have no id; order is their identity
                  key={index}
                  className="space-y-4 rounded-lg border p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <legend className="text-sm font-semibold">Rekening {index + 1}</legend>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => accounts.removeValue(index)}
                    >
                      <Trash2 aria-hidden="true" />
                      Hapus rekening
                    </Button>
                  </div>
                  <form.AppField name={`gift.accounts[${index}].bankName`}>
                    {(field) => <field.TextField label="Bank / dompet digital" placeholder="BCA" />}
                  </form.AppField>
                  <form.AppField name={`gift.accounts[${index}].accountNumber`}>
                    {(field) => <field.TextField label="Nomor rekening" inputMode="numeric" />}
                  </form.AppField>
                  <form.AppField name={`gift.accounts[${index}].accountHolder`}>
                    {(field) => <field.TextField label="Atas nama" />}
                  </form.AppField>
                </fieldset>
              ))}
              {accounts.state.value.length < CONTENT_LIMITS.giftAccounts ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    accounts.pushValue({ bankName: '', accountNumber: '', accountHolder: '' })
                  }
                >
                  <Plus aria-hidden="true" />
                  Tambah rekening
                </Button>
              ) : null}
            </div>
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const RsvpSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function RsvpSection({ form, unsupported }) {
    return (
      <SectionShell
        section="rsvp"
        description="Konfirmasi kehadiran tamu (formulir tersedia di modul berikutnya)."
        badge={<UnsupportedBadge section="rsvp" unsupported={unsupported} />}
      >
        <form.Field name="rsvp.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan RSVP"
            />
          )}
        </form.Field>
        <form.Field name="rsvp.showWishes">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan ucapan tamu"
            />
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const MusicSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function MusicSection({ form, library, unsupported }) {
    return (
      <SectionShell
        section="music"
        description="Musik latar yang diputar setelah undangan dibuka."
        badge={<UnsupportedBadge section="music" unsupported={unsupported} />}
      >
        <form.Field name="music.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Putar musik"
            />
          )}
        </form.Field>
        <form.Field name="music.track">
          {(field) => (
            <div className="space-y-2">
              {field.state.value ? (
                <div className="flex items-center gap-3 text-sm">
                  <span>Musik dipilih.</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => field.handleChange(undefined)}
                  >
                    Hapus pilihan
                  </Button>
                </div>
              ) : null}
              <MediaPicker
                kind="audio"
                library={library}
                selected={field.state.value ? [field.state.value.mediaId] : []}
                triggerLabel={field.state.value ? 'Ganti musik' : 'Pilih musik'}
                onConfirm={([mediaId]) => field.handleChange(mediaId ? { mediaId } : undefined)}
              />
            </div>
          )}
        </form.Field>
      </SectionShell>
    )
  },
})

export const ClosingSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function ClosingSection({ form, unsupported }) {
    return (
      <SectionShell
        section="closing"
        description="Ucapan terima kasih di akhir undangan."
        badge={<UnsupportedBadge section="closing" unsupported={unsupported} />}
      >
        <form.Field name="closing.enabled">
          {(field) => (
            <SectionToggle
              checked={field.state.value}
              onChange={field.handleChange}
              label="Tampilkan penutup"
            />
          )}
        </form.Field>
        <form.AppField name="closing.message">
          {(field) => <field.TextAreaField label="Pesan penutup" rows={4} />}
        </form.AppField>
      </SectionShell>
    )
  },
})
