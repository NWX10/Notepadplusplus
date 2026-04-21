import { log } from './logger'

interface LocalFontEntry {
  family: string
  fullName?: string
  postscriptName?: string
  style?: string
}

interface QueryLocalFontsApi {
  queryLocalFonts(): Promise<LocalFontEntry[]>
}

const FALLBACK_FONTS = [
  'Arial',
  'Arial Black',
  'Arial Narrow',
  'Calibri',
  'Cambria',
  'Candara',
  'Century Gothic',
  'Comic Sans MS',
  'Consolas',
  'Constantia',
  'Corbel',
  'Courier New',
  'Ebrima',
  'Franklin Gothic',
  'Gabriola',
  'Gadugi',
  'Garamond',
  'Georgia',
  'Helvetica',
  'Helvetica Neue',
  'Impact',
  'Lucida Console',
  'Lucida Sans Unicode',
  'Microsoft Sans Serif',
  'MS Gothic',
  'MV Boli',
  'Palatino',
  'Palatino Linotype',
  'Segoe Print',
  'Segoe Script',
  'Segoe UI',
  'Segoe UI Black',
  'Segoe UI Emoji',
  'Segoe UI Historic',
  'Segoe UI Light',
  'Segoe UI Semibold',
  'Segoe UI Symbol',
  'SimSun',
  'Sitka',
  'Sylfaen',
  'Symbol',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Verdana',
  'Webdings',
  'Wingdings',
  'Yu Gothic'
]

const ARABIC_HINT_FONTS = [
  'Tahoma',
  'Segoe UI',
  'Arial',
  'Sakkal Majalla',
  'Simplified Arabic',
  'Traditional Arabic',
  'Andalus',
  'Aldhabi',
  'Urdu Typesetting'
]

export interface SystemFontInfo {
  family: string
  isAvailable: boolean
}

let cache: SystemFontInfo[] | null = null
let pending: Promise<SystemFontInfo[]> | null = null

function unique(values: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const v of values) {
    const key = v.trim()
    if (!key || seen.has(key.toLowerCase())) continue
    seen.add(key.toLowerCase())
    out.push(key)
  }
  return out
}

function isFontAvailable(family: string): boolean {
  if (typeof document === 'undefined') return true
  try {
    if ('fonts' in document) {
      const fontSet = (document as Document & { fonts?: { check(spec: string): boolean } }).fonts
      if (fontSet?.check) return fontSet.check(`12px "${family.replace(/"/g, '\\"')}"`)
    }
    return true
  } catch {
    return true
  }
}

function probeFallbackFonts(): SystemFontInfo[] {
  const list = unique([...FALLBACK_FONTS, ...ARABIC_HINT_FONTS])
  return list
    .map((family) => ({ family, isAvailable: isFontAvailable(family) }))
    .filter((entry) => entry.isAvailable)
}

export function isLocalFontsApiAvailable(): boolean {
  if (typeof window === 'undefined') return false
  return 'queryLocalFonts' in window
}

export function getCachedSystemFonts(): SystemFontInfo[] | null {
  return cache
}

export async function loadSystemFonts(): Promise<SystemFontInfo[]> {
  if (cache) return cache
  if (pending) return pending
  pending = (async () => {
    if (typeof window === 'undefined') {
      cache = []
      return cache
    }
    if (isLocalFontsApiAvailable()) {
      try {
        const fonts = await (window as unknown as QueryLocalFontsApi).queryLocalFonts()
        const families = unique(fonts.map((f) => f.family))
        cache = families.map((family) => ({ family, isAvailable: true }))
        return cache
      } catch (err) {
        log.warn('systemFonts', 'queryLocalFonts failed, falling back to common fonts list', err)
      }
    }
    cache = probeFallbackFonts()
    return cache
  })()
  try {
    return await pending
  } finally {
    pending = null
  }
}

export function clearSystemFontsCache(): void {
  cache = null
}
