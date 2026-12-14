// The content sections of the editor (one TanStack Form, split with withForm).

import { cn } from 'cn'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { type ReactNode, useEffect, useId, useState } from 'react'
import {
  CONTENT_LIMITS,
  EVENT_TIME_ZONES,
  type InvitationEvent,
  type OptionalSection,
} from '@/features/content/content.schema'
import { WORDS_TEMPLATES, type WordsTemplate } from '@/features/content/content-words'
import { TIME_ZONE_LABEL } from '@/features/content/event-time'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Switch } from '@/shared/ui/switch'
import { editorFormOptions, withForm } from './editor-form'
import {
  EDITOR_SECTION_LABELS,
  type EditorSection,
  OPEN_SECTION_EVENT,
  sectionAnchor,
} from './editor-labels'
import { ChosenPhoto, type LibraryItem, MediaPicker } from './media-picker'

type SectionProps = { library: LibraryItem[]; unsupported: OptionalSection[] }
const sectionProps: SectionProps = { library: [], unsupported: [] }

const urlOf = (library: LibraryItem[], mediaId: string) =>
  library.find((item) => item.id === mediaId)?.url

/**
 * A collapsible section (heading + disclosure button). Content stays mounted while closed, so
 * nothing typed is lost; links from the missing-items list open it (OPEN_SECTION_EVENT).
 */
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
  const [open, setOpen] = useState(defaultOpen)
  const contentId = useId()
  // Syncs with a browser event: "open this section" from the missing-items list.
  useEffect(() => {
    const onOpen = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === section) setOpen(true)
    }
    window.addEventListener(OPEN_SECTION_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_SECTION_EVENT, onOpen)
  }, [section])

  return (
    <section
      id={sectionAnchor(section)}
      className="scroll-mt-28 rounded-xl bg-card ring-1 ring-foreground/10"
    >
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-3 rounded-xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-foreground">
              {EDITOR_SECTION_LABELS[section]}
            </span>
            <span className="block text-sm font-normal text-muted-foreground">{description}</span>
          </span>
          {badge}
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </button>
      </h2>
      <div id={contentId} hidden={!open} className="space-y-4 border-t p-4">
        {children}
      </div>
    </section>
  )
}

/**
 * A short optional section for the side column (on/off and little else): always open, so the
 * switch is one tap away. Keeps the section anchor for the missing-items list.
 */
function SideSection({
  section,
  badge,
  children,
}: {
  section: EditorSection
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <section
      id={sectionAnchor(section)}
      className="scroll-mt-28 space-y-2 py-4 first:pt-0 last:pb-0"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-sm font-semibold">{EDITOR_SECTION_LABELS[section]}</h3>
        {badge}
      </div>
      {children}
    </section>
  )
}

/** "Aktif" / "Nonaktif" so a closed optional section still shows its state. */
function OnOffBadge({ on }: { on: boolean }) {
  return <Badge variant={on ? 'secondary' : 'muted'}>{on ? 'Aktif' : 'Nonaktif'}</Badge>
}

/** Removing an event, story or account always asks first (it is autosaved right away). */
function RemoveItemButton({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <ConfirmDialog
      trigger={
        <Button type="button" variant="ghost" size="sm" className="text-destructive">
          <Trash2 aria-hidden="true" />
          <span>
            Hapus<span className="sr-only"> {label}</span>
          </span>
        </Button>
      }
      title={`Hapus ${label}?`}
      description="Isinya ikut terhapus dari draf."
      confirmLabel="Hapus"
      tone="destructive"
      onConfirm={onRemove}
    />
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
          {(field) => <field.TextField label="Judul" placeholder="Undangan Pernikahan" />}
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

const TEMPLATE_OPENINGS = new Set(WORDS_TEMPLATES.map((template) => template.words.opening))
const TEMPLATE_HOST_INTROS = new Set(WORDS_TEMPLATES.map((template) => template.words.hostIntro))

export const WordsSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function WordsSection({ form }) {
    // Kept after closing (`open: false`) so the dialog title stays right while it closes.
    const [pending, setPending] = useState<{ template: WordsTemplate; open: boolean } | null>(null)
    const templatesId = useId()

    function apply(template: WordsTemplate) {
      form.setFieldValue('words.opening', template.words.opening)
      form.setFieldValue('words.hostIntro', template.words.hostIntro)
    }

    /** Text the customer wrote themselves (not empty, not a template's) is replaced only after asking. */
    function choose(template: WordsTemplate) {
      const opening = form.getFieldValue('words.opening') ?? ''
      const hostIntro = form.getFieldValue('words.hostIntro') ?? ''
      const ownText =
        (opening !== '' && !TEMPLATE_OPENINGS.has(opening)) ||
        (hostIntro !== '' && !TEMPLATE_HOST_INTROS.has(hostIntro))
      if (ownText) setPending({ template, open: true })
      else apply(template)
    }

    return (
      <SectionShell
        section="words"
        description="Salam pembuka dan siapa yang mengundang, dengan bahasa Anda sendiri."
      >
        <fieldset id={templatesId} className="space-y-2">
          <legend className="text-sm font-medium">Mulai dari template</legend>
          <form.Subscribe selector={(formState) => formState.values.words}>
            {(words) => (
              <div className="flex flex-wrap gap-2">
                {WORDS_TEMPLATES.map((template) => {
                  const active =
                    words?.opening === template.words.opening &&
                    words?.hostIntro === template.words.hostIntro
                  return (
                    <Button
                      key={template.id}
                      type="button"
                      variant={active ? 'secondary' : 'outline'}
                      size="sm"
                      aria-pressed={active}
                      data-template={template.id}
                      onClick={() => choose(template)}
                    >
                      {template.label}
                    </Button>
                  )
                })}
              </div>
            )}
          </form.Subscribe>
        </fieldset>
        <form.AppField name="words.opening">
          {(field) => (
            <field.TextAreaField
              label="Salam & kata pengantar (opsional)"
              description="Tampil di awal undangan, tepat sebelum nama mempelai."
              rows={5}
            />
          )}
        </form.AppField>
        <form.AppField name="words.hostIntro">
          {(field) => (
            <field.TextAreaField
              label="Kalimat sebelum nama pengundang (opsional)"
              description="Mis. Kami yang berbahagia,"
              rows={2}
            />
          )}
        </form.AppField>
        <form.AppField name="words.hosts">
          {(field) => (
            <field.TextAreaField
              label="Yang mengundang (opsional)"
              description="Mis. Keluarga Bapak ... & Ibu ... (satu keluarga per baris). Isi bila undangan dikirim keluarga; kosongkan untuk memakai nama mempelai."
              rows={2}
            />
          )}
        </form.AppField>
        <ConfirmDialog
          open={pending?.open ?? false}
          onOpenChange={(open) => {
            if (!open) setPending((current) => current && { ...current, open: false })
          }}
          title={`Ganti dengan template ${pending?.template.label ?? ''}?`}
          description="Salam pembuka dan kalimat sebelum nama pengundang yang sudah Anda tulis akan diganti."
          confirmLabel="Ganti"
          // The dialog has no trigger: focus returns to the template that was chosen.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            document
              .getElementById(templatesId)
              ?.querySelector<HTMLElement>(`[data-template="${pending?.template.id ?? ''}"]`)
              ?.focus()
          }}
          onConfirm={() => {
            if (pending) apply(pending.template)
          }}
        />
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
                    <RemoveItemButton
                      label={`acara ${index + 1}`}
                      onRemove={() => events.removeValue(index)}
                    />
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
                        label="Tautan Google Maps (opsional)"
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
      <SideSection
        section="countdown"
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
      </SideSection>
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
        badge={
          <>
            <form.Subscribe selector={(formState) => formState.values.loveStory.enabled}>
              {(on) => <OnOffBadge on={on} />}
            </form.Subscribe>
            <UnsupportedBadge section="loveStory" unsupported={unsupported} />
          </>
        }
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
                    <RemoveItemButton
                      label={`cerita ${index + 1}`}
                      onRemove={() => items.removeValue(index)}
                    />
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
        badge={
          <>
            <form.Subscribe selector={(formState) => formState.values.gallery.enabled}>
              {(on) => <OnOffBadge on={on} />}
            </form.Subscribe>
            <UnsupportedBadge section="gallery" unsupported={unsupported} />
          </>
        }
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
        badge={
          <>
            <form.Subscribe selector={(formState) => formState.values.gift.enabled}>
              {(on) => <OnOffBadge on={on} />}
            </form.Subscribe>
            <UnsupportedBadge section="gift" unsupported={unsupported} />
          </>
        }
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
                    <RemoveItemButton
                      label={`rekening ${index + 1}`}
                      onRemove={() => accounts.removeValue(index)}
                    />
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
      <SideSection
        section="rsvp"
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
        {/* Wishes live in the RSVP section: the choice only matters while RSVP is on. */}
        <form.Subscribe selector={(formState) => formState.values.rsvp.enabled}>
          {(rsvpOn) =>
            rsvpOn ? (
              <form.Field name="rsvp.showWishes">
                {(field) => (
                  <SectionToggle
                    checked={field.state.value}
                    onChange={field.handleChange}
                    label="Tampilkan ucapan tamu"
                  />
                )}
              </form.Field>
            ) : null
          }
        </form.Subscribe>
      </SideSection>
    )
  },
})

export const MusicSection = withForm({
  ...editorFormOptions,
  props: sectionProps,
  render: function MusicSection({ form, library, unsupported }) {
    return (
      <SideSection
        section="music"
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
        {/* The song is only chosen while music is on (a chosen song is kept when off). */}
        <form.Subscribe selector={(formState) => formState.values.music.enabled}>
          {(musicOn) =>
            musicOn ? (
              <form.Field name="music.track">
                {(field) => (
                  <div className="space-y-2">
                    {field.state.value ? (
                      // biome-ignore lint/a11y/useMediaCaption: background music has no spoken content
                      <audio
                        controls
                        preload="none"
                        src={urlOf(library, field.state.value.mediaId)}
                        className="w-full"
                      />
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <MediaPicker
                        kind="audio"
                        library={library}
                        selected={field.state.value ? [field.state.value.mediaId] : []}
                        triggerLabel={field.state.value ? 'Ganti musik' : 'Pilih musik'}
                        onConfirm={([mediaId]) =>
                          field.handleChange(mediaId ? { mediaId } : undefined)
                        }
                      />
                      {field.state.value ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => field.handleChange(undefined)}
                        >
                          Hapus pilihan
                        </Button>
                      ) : null}
                    </div>
                  </div>
                )}
              </form.Field>
            ) : null
          }
        </form.Subscribe>
      </SideSection>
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
        badge={
          <>
            <form.Subscribe selector={(formState) => formState.values.closing.enabled}>
              {(on) => <OnOffBadge on={on} />}
            </form.Subscribe>
            <UnsupportedBadge section="closing" unsupported={unsupported} />
          </>
        }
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
