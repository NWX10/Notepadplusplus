import { FONT_OPTIONS, clampFontSize, findFontByFamily } from '@/lib/fonts'
import { FontPicker } from '@/components/editor/FontPicker'
import { FontSizePicker } from '@/components/editor/FontSizePicker'
import {
  Divider,
  Field,
  type PanelProps,
  RangeInput,
  SectionHeader,
  Toggle
} from './common'

export function EditorPanel({ draft, set }: PanelProps): JSX.Element {
  const stored = (draft.defaultFont ?? '').trim()
  const matchedById =
    FONT_OPTIONS.find((f) => f.id.toLowerCase() === stored.toLowerCase()) ??
    FONT_OPTIONS.find((f) => f.label.toLowerCase().startsWith(stored.toLowerCase()))
  const familyValue = matchedById?.family ?? (stored.includes(',') ? stored : '')
  const previewFontOpt = findFontByFamily(familyValue) ?? matchedById ?? FONT_OPTIONS[0]
  const previewFamily = familyValue || previewFontOpt.family

  return (
    <div className="space-y-7">
      <SectionHeader
        title="Typography"
        description="Choose the look and feel for new scripts. Existing scripts keep their fonts."
      />
      <Field
        label="Default font"
        hint="Bundled fonts plus any installed system font (Local Font Access)."
      >
        <div className="space-y-2.5">
          <FontPicker
            family={previewFamily}
            onChange={(family) => {
              const known = findFontByFamily(family)
              set('defaultFont', known?.id ?? family)
            }}
            width={260}
          />
          <div
            className="rounded-lg border border-border bg-surface-2/50 px-4 py-3 text-base"
            style={{
              fontFamily: previewFamily,
              fontSize: `${draft.defaultFontSize}px`,
              lineHeight: draft.defaultLineHeight
            }}
          >
            The quick brown fox jumps over the lazy dog. مرحباً بك في عالم الكتابة.
          </div>
        </div>
      </Field>
      <Field label="Default size" hint="Type any value or pick a preset.">
        <FontSizePicker
          value={clampFontSize(draft.defaultFontSize)}
          onChange={(n) => set('defaultFontSize', n)}
          width={140}
        />
      </Field>
      <Field label="Line height">
        <RangeInput
          min={1.2}
          max={2.4}
          step={0.05}
          value={draft.defaultLineHeight}
          onChange={(v) => set('defaultLineHeight', v)}
          format={(v) => v.toFixed(2)}
        />
      </Field>
      <Field label="Page width" hint="Maximum width of the writing area, in pixels.">
        <RangeInput
          min={520}
          max={1200}
          step={20}
          value={draft.pageWidth}
          onChange={(v) => set('pageWidth', v)}
          format={(v) => `${v}px`}
        />
      </Field>

      <Divider />

      <SectionHeader title="Behavior" />
      <Field label="Auto-detect Arabic direction">
        <Toggle
          checked={draft.autoRtlDetect}
          onChange={(v) => set('autoRtlDetect', v)}
          description="Switches paragraphs to RTL when Arabic text is detected"
        />
      </Field>
      <Field label="Browser spellcheck">
        <Toggle
          checked={draft.spellcheckEnabled}
          onChange={(v) => set('spellcheckEnabled', v)}
          description="Use the OS-level squiggly underline (LanguageTool is recommended instead)"
        />
      </Field>
      <Field label="Auto-save delay" hint="How long to wait after typing stops before saving.">
        <RangeInput
          min={200}
          max={3000}
          step={100}
          value={draft.autoSaveDebounceMs}
          onChange={(v) => set('autoSaveDebounceMs', v)}
          format={(v) => `${v} ms`}
        />
      </Field>
    </div>
  )
}
