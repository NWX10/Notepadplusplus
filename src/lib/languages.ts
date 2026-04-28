export const ARABIC_RANGE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/

export function detectLanguage(text: string): 'ar' | 'en' {
  const sample = text.slice(0, 600)
  if (ARABIC_RANGE.test(sample)) {
    let arabic = 0
    let latin = 0
    for (const ch of sample) {
      if (ARABIC_RANGE.test(ch)) arabic++
      else if (/[A-Za-z]/.test(ch)) latin++
    }
    if (arabic >= latin) return 'ar'
  }
  return 'en'
}

export type BlockDirectionValue = 'ltr' | 'rtl' | null

export function getAutoDetectedBlockDirection({
  text,
  currentDir,
  enabled
}: {
  text: string
  currentDir: BlockDirectionValue
  enabled: boolean
}): BlockDirectionValue {
  if (!enabled || text.trim().length === 0) return currentDir
  if (currentDir === 'ltr') return currentDir
  return detectLanguage(text) === 'ar' ? 'rtl' : null
}

export const TRANSLATE_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'auto', label: 'Detect language' },
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'Arabic' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'it', label: 'Italian' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'ru', label: 'Russian' },
  { code: 'tr', label: 'Turkish' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Chinese (Simplified)' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ur', label: 'Urdu' },
  { code: 'fa', label: 'Persian' }
]

const TRANSLATE_TARGET_CODES = new Set(
  TRANSLATE_LANGUAGES.filter((language) => language.code !== 'auto').map(
    (language) => language.code
  )
)

export function normalizeTranslateTarget(value: string | null | undefined): string {
  const code = value?.trim()
  if (!code || code === 'auto' || !TRANSLATE_TARGET_CODES.has(code)) return 'en'
  return code
}

export function chooseTranslateTargetForSource(source: string, requestedTarget: string): string {
  const target = normalizeTranslateTarget(requestedTarget)
  if (!source.trim()) return target
  const detected = detectLanguage(source)
  if (detected === 'ar' && target === 'ar') return 'en'
  if (detected === 'en' && target === 'en') return 'ar'
  return target
}

export const GRAMMAR_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'ar', label: 'Arabic' }
]
