import { Check } from 'lucide-react'
import { COLOR_SWATCHES } from '@/lib/fonts'
import { ColorSwatch } from '@/components/ui/ColorSwatch'
import { cn } from '@/lib/cn'
import {
  Divider,
  Field,
  type PanelProps,
  SectionHeader,
  Toggle
} from './common'

export const ACCENT_PRESETS: { id: string; label: string; color: string }[] = [
  { id: 'midnight', label: 'Violet', color: '#a78bfa' },
  { id: 'ocean', label: 'Ocean', color: '#60a5fa' },
  { id: 'forest', label: 'Forest', color: '#34d399' },
  { id: 'sunset', label: 'Sunset', color: '#fb7185' },
  { id: 'amber', label: 'Amber', color: '#fbbf24' },
  { id: 'rose', label: 'Rose', color: '#f472b6' },
  { id: 'cyan', label: 'Cyan', color: '#22d3ee' },
  { id: 'mono', label: 'Mono', color: '#a0a0b0' }
]

function ThemeSection({ draft, set }: PanelProps): JSX.Element {
  return (
    <>
      <SectionHeader
        title="Theme"
        description="Pick an accent color or set a fully custom one. The accent is used across menus, buttons, and selections."
      />
      <Field label="Accent presets">
        <div className="flex flex-wrap gap-2">
          {ACCENT_PRESETS.map((p) => {
            const isActive = draft.themeAccent.toLowerCase() === p.color.toLowerCase()
            return (
              <button
                key={p.id}
                onClick={() => {
                  set('themeAccent', p.color)
                  set('themePreset', p.id)
                }}
                className={cn(
                  'group relative flex flex-col items-center gap-1.5 rounded-lg p-2.5 border transition-colors',
                  isActive
                    ? 'border-accent bg-accent/10'
                    : 'border-border hover:border-border-strong hover:bg-surface-2'
                )}
              >
                <span
                  className="h-7 w-7 rounded-full ring-2 ring-offset-2 ring-offset-bg"
                  style={{ background: p.color, ['--tw-ring-color' as string]: p.color + '55' }}
                />
                <span className="text-[10px] text-text-dim">{p.label}</span>
                {isActive && (
                  <span className="absolute top-1 right-1 text-accent">
                    <Check size={11} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Field>
      <Field
        label="Custom accent"
        hint="Use any hex color. The whole UI updates live as you type — changes are kept only when you save."
      >
        <div className="flex items-center gap-3">
          <ColorSwatch
            value={draft.themeAccent}
            swatches={COLOR_SWATCHES}
            onChange={(c) => {
              set('themeAccent', c)
              set('themePreset', 'custom')
            }}
            showCustom
            trigger={
              <button
                className="h-9 w-9 rounded-md border border-border-strong"
                style={{ background: draft.themeAccent }}
              />
            }
          />
          <input
            type="text"
            value={draft.themeAccent}
            onChange={(e) => {
              set('themeAccent', e.target.value)
              set('themePreset', 'custom')
            }}
            className="w-32 bg-surface-2 border border-border rounded-md px-2.5 py-1.5 text-xs font-mono outline-none focus:border-accent/50"
          />
          <div className="ml-auto px-3 py-1.5 rounded-md text-xs font-medium bg-accent/15 text-accent border border-accent/30">
            Live preview
          </div>
        </div>
      </Field>
    </>
  )
}

function InterfaceSection({ draft, set }: PanelProps): JSX.Element {
  return (
    <>
      <SectionHeader
        title="Interface"
        description="Control density, motion, and which elements show up around the editor."
      />
      <Field label="Animations">
        <Toggle
          checked={draft.uiAnimationsEnabled}
          onChange={(v) => set('uiAnimationsEnabled', v)}
          description="Smooth transitions when opening panels and switching tabs"
        />
      </Field>
      <Field label="Word count in status bar">
        <Toggle
          checked={draft.showWordCount}
          onChange={(v) => set('showWordCount', v)}
          description="Show real-time word and character counts"
        />
      </Field>
      <Field label="Reading time in status bar">
        <Toggle
          checked={draft.showReadingTime}
          onChange={(v) => set('showReadingTime', v)}
          description="Estimated time to read the current script aloud"
        />
      </Field>
    </>
  )
}

export function Appearance({ draft, set }: PanelProps): JSX.Element {
  return (
    <div className="space-y-7">
      <ThemeSection draft={draft} set={set} />
      <Divider />
      <InterfaceSection draft={draft} set={set} />
    </div>
  )
}
