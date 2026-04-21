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

export const GRAMMAR_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'ar', label: 'Arabic' }
]
