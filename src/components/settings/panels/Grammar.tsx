import { Field, type PanelProps, Helper, SectionHeader, Toggle } from './common'

export function Grammar({ draft, set }: PanelProps): JSX.Element {
  return (
    <div className="space-y-7">
      <SectionHeader
        title="LanguageTool"
        description="Free public API works out of the box. Add your premium credentials for higher limits and the dedicated server."
      />
      <Field label="Enable grammar checks">
        <Toggle
          checked={draft.languageToolEnabled}
          onChange={(v) => set('languageToolEnabled', v)}
        />
      </Field>
      <Field label="API endpoint">
        <input
          value={draft.languageToolEndpoint}
          onChange={(e) => set('languageToolEndpoint', e.target.value)}
          placeholder="https://api.languagetool.org"
          className="flex-1 bg-surface-2 border border-border rounded-md px-2.5 py-1.5 text-sm outline-none focus:border-accent/50"
        />
      </Field>
      <Field label="Username (optional)">
        <input
          value={draft.languageToolUsername}
          onChange={(e) => set('languageToolUsername', e.target.value)}
          placeholder="your account email"
          className="flex-1 bg-surface-2 border border-border rounded-md px-2.5 py-1.5 text-sm outline-none focus:border-accent/50"
        />
      </Field>
      <Field label="API key (optional)">
        <input
          type="password"
          value={draft.languageToolApiKey}
          onChange={(e) => set('languageToolApiKey', e.target.value)}
          placeholder="leave blank to use the public free tier"
          className="flex-1 bg-surface-2 border border-border rounded-md px-2.5 py-1.5 text-sm outline-none focus:border-accent/50"
        />
      </Field>
      <Helper href="https://languagetool.org/proofreading-api">
        Get a LanguageTool premium key
      </Helper>
    </div>
  )
}
