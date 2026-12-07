import { useState } from 'react'
import { OPTIONAL_SECTIONS } from '@/features/content/content.schema'
import { findTheme } from '@/themes/registry'
import {
  ClosingSection,
  CountdownSection,
  CoupleSection,
  CoverSection,
  EventsSection,
  GallerySection,
  GiftSection,
  LoveStorySection,
  MusicSection,
  RsvpSection,
} from './content-sections'
import { editorFormOptions, useAppForm } from './editor-form'
import type { EditorState } from './editor-labels'
import type { LibraryItem } from './media-picker'
import { PublishBar } from './publish-bar'
import { SettingsPanel } from './settings-panel'
import { useDraftAutosave } from './use-draft-autosave'

export function InvitationEditor({
  state,
  library,
}: {
  state: EditorState
  library: LibraryItem[]
}) {
  const [unpublished, setUnpublished] = useState(state.hasUnpublishedChanges)
  const autosave = useDraftAutosave(state.draftRevision, () => setUnpublished(true))
  const form = useAppForm({
    ...editorFormOptions,
    defaultValues: state.draft,
    // Every change goes to the autosave at once (it marks "pending" and debounces itself).
    listeners: { onChange: ({ formApi }) => autosave.schedule(formApi.state.values) },
  })
  const theme = findTheme(state.themeId)
  const sectionProps = {
    library,
    // Every optional section this theme does not show, enabled or not.
    unsupported: theme
      ? OPTIONAL_SECTIONS.filter((section) => !theme.supportedSections.includes(section))
      : [],
  }

  return (
    <div className="space-y-6">
      <form.Subscribe selector={(formState) => formState.values}>
        {(values) => (
          <PublishBar
            state={state}
            values={values}
            saveStatus={autosave.status}
            flush={autosave.flush}
            hasUnpublishedChanges={unpublished || state.hasUnpublishedChanges}
            onPublished={() => setUnpublished(false)}
          />
        )}
      </form.Subscribe>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* First on phones (theme and address are first decisions); right column on desktop. */}
        <div className="lg:col-start-2 lg:row-start-1">
          <SettingsPanel state={state} />
        </div>
        <form
          noValidate
          className="space-y-4 lg:col-start-1 lg:row-start-1"
          onSubmit={(event) => event.preventDefault()}
        >
          <CoverSection form={form} {...sectionProps} />
          <CoupleSection form={form} {...sectionProps} />
          <EventsSection form={form} {...sectionProps} />
          <CountdownSection form={form} {...sectionProps} />
          <LoveStorySection form={form} {...sectionProps} />
          <GallerySection form={form} {...sectionProps} />
          <GiftSection form={form} {...sectionProps} />
          <RsvpSection form={form} {...sectionProps} />
          <MusicSection form={form} {...sectionProps} />
          <ClosingSection form={form} {...sectionProps} />
        </form>
      </div>
    </div>
  )
}
