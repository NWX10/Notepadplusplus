import { Select } from '@/components/ui/Select'
import { Field, type PanelProps, Helper, SectionHeader } from './common'

export function Translation({ draft, set }: PanelProps): JSX.Element {
  return (
    <div className="space-y-7">
      <SectionHeader
        title="Translator"
        description="MyMemory is used for free. Drop in a Google Cloud Translate v2 key to use Google's higher-quality service automatically."
      />
      <Field label="Default target language">
        <Select
          value={draft.defaultTargetLanguage}
          onValueChange={(v) => set('defaultTargetLanguage', v)}
          options={[
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'Arabic (العربية)' },
            { value: 'es', label: 'Spanish (Español)' },
            { value: 'fr', label: 'French (Français)' },
            { value: 'de', label: 'German (Deutsch)' },
            { value: 'it', label: 'Italian (Italiano)' },
            { value: 'pt', label: 'Portuguese (Português)' },
            { value: 'ru', label: 'Russian (Русский)' },
            { value: 'tr', label: 'Turkish (Türkçe)' },
            { value: 'hi', label: 'Hindi (हिन्दी)' },
            { value: 'zh', label: 'Chinese (中文)' },
            { value: 'ja', label: 'Japanese (日本語)' },
            { value: 'ko', label: 'Korean (한국어)' }
          ]}
          width={260}
        />
      </Field>
      <Field label="Google Translate API key (optional)">
        <input
          type="password"
          value={draft.googleTranslateApiKey}
          onChange={(e) => set('googleTranslateApiKey', e.target.value)}
          placeholder="leave blank to use MyMemory free API"
          className="flex-1 bg-surface-2 border border-border rounded-md px-2.5 py-1.5 text-sm outline-none focus:border-accent/50"
        />
      </Field>
      <Helper href="https://cloud.google.com/translate/docs/setup">
        Get a Google Translate API key
      </Helper>
    </div>
  )
}
