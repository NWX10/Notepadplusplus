import { Layout } from 'lucide-react'
import {
  Divider,
  Field,
  type PanelProps,
  RangeInput,
  SectionHeader,
  Toggle
} from './common'

export function Writing({ draft, set }: PanelProps): JSX.Element {
  return (
    <div className="space-y-7">
      <SectionHeader
        title="Goals"
        description="Stay motivated with daily writing goals. Progress is shown in the status bar."
      />
      <Field label="Daily word goal" hint="Set to 0 to disable goal tracking.">
        <RangeInput
          min={0}
          max={5000}
          step={50}
          value={draft.dailyWordGoal}
          onChange={(v) => set('dailyWordGoal', v)}
          format={(v) => (v === 0 ? 'off' : `${v} words/day`)}
        />
      </Field>

      <Divider />

      <SectionHeader title="Layout" />
      <Field label="Show sidebar by default">
        <Toggle checked={draft.showSidebar} onChange={(v) => set('showSidebar', v)} />
      </Field>
      <div className="rounded-lg border border-border bg-surface-2/40 px-4 py-3 text-[12px] text-text-dim">
        <div className="flex items-center gap-2 font-medium text-text mb-1.5">
          <Layout size={13} className="text-accent" /> Tip
        </div>
        Press{' '}
        <kbd className="px-1.5 py-0.5 rounded border border-border-strong bg-surface text-[10px]">
          F11
        </kbd>{' '}
        to enter focus mode and hide every chrome element.
      </div>
    </div>
  )
}
