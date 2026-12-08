import { useState } from 'react'
import {
  EMPTY_WORDS,
  type InvitationContent,
  OPTIONAL_SECTIONS,
} from '@/features/content/content.schema'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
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
  WordsSection,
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
  // Content saved before M11 has no `words` yet: start them empty.
  const defaultValues: InvitationContent = {
    ...state.draft,
    words: state.draft.words ?? { ...EMPTY_WORDS },
  }
  const form = useAppForm({
    ...editorFormOptions,
    defaultValues,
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
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/*
          Side column from xl (narrower screens keep one readable column). It stays in view while
          the long form scrolls, with the often-used on/off sections on top. On phones and tablets
          it dissolves into the page order: settings, then the content, then the extra sections.
        */}
        <div className="contents xl:sticky xl:top-24 xl:col-start-2 xl:row-start-1 xl:flex xl:max-h-[calc(100dvh-7rem)] xl:flex-col xl:gap-4 xl:overflow-y-auto xl:overscroll-contain xl:pb-2">
          <div className="order-1">
            <SettingsPanel state={state} />
          </div>
          <Card className="order-3 gap-0 py-0 xl:order-first">
            <CardHeader className="border-b py-4">
              <CardTitle>
                <h2>Bagian tambahan</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y px-4 py-4">
              <CountdownSection form={form} {...sectionProps} />
              <RsvpSection form={form} {...sectionProps} />
              <MusicSection form={form} {...sectionProps} />
            </CardContent>
          </Card>
        </div>
        <form
          noValidate
          className="order-2 space-y-4 xl:col-start-1 xl:row-start-1"
          onSubmit={(event) => event.preventDefault()}
        >
          <CoverSection form={form} {...sectionProps} />
          <CoupleSection form={form} {...sectionProps} />
          <WordsSection form={form} {...sectionProps} />
          <EventsSection form={form} {...sectionProps} />
          <LoveStorySection form={form} {...sectionProps} />
          <GallerySection form={form} {...sectionProps} />
          <GiftSection form={form} {...sectionProps} />
          <ClosingSection form={form} {...sectionProps} />
        </form>
      </div>
    </div>
  )
}
