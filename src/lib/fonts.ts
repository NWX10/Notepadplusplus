export type FontScript = 'latin' | 'arabic' | 'mono' | 'display' | 'system'

export interface FontOption {
  id: string
  label: string
  family: string
  script: FontScript
  weight?: number
  source?: 'bundled' | 'system'
}

export const FONT_OPTIONS: FontOption[] = [
  { id: 'inter', label: 'Inter', family: 'Inter, sans-serif', script: 'latin', source: 'bundled' },
  {
    id: 'roboto',
    label: 'Roboto',
    family: 'Roboto, system-ui, sans-serif',
    script: 'latin',
    source: 'bundled'
  },
  {
    id: 'poppins',
    label: 'Poppins',
    family: 'Poppins, system-ui, sans-serif',
    script: 'latin',
    source: 'bundled'
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    family: '"Space Grotesk", system-ui, sans-serif',
    script: 'latin',
    source: 'bundled'
  },
  {
    id: 'lora',
    label: 'Lora (serif)',
    family: 'Lora, Georgia, serif',
    script: 'latin',
    source: 'bundled'
  },
  {
    id: 'merriweather',
    label: 'Merriweather (serif)',
    family: 'Merriweather, Georgia, serif',
    script: 'latin',
    source: 'bundled'
  },
  {
    id: 'crimson-pro',
    label: 'Crimson Pro (serif)',
    family: '"Crimson Pro", Georgia, serif',
    script: 'latin',
    source: 'bundled'
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    family: '"Playfair Display", Georgia, serif',
    script: 'display',
    source: 'bundled'
  },
  {
    id: 'bebas-neue',
    label: 'Bebas Neue',
    family: '"Bebas Neue", Impact, sans-serif',
    script: 'display',
    source: 'bundled'
  },
  {
    id: 'caveat',
    label: 'Caveat (handwriting)',
    family: 'Caveat, "Comic Sans MS", cursive',
    script: 'display',
    source: 'bundled'
  },
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    family: '"JetBrains Mono", ui-monospace, monospace',
    script: 'mono',
    source: 'bundled'
  },
  {
    id: 'fira-code',
    label: 'Fira Code',
    family: '"Fira Code", ui-monospace, monospace',
    script: 'mono',
    source: 'bundled'
  },
  {
    id: 'cairo',
    label: 'Cairo (Arabic)',
    family: 'Cairo, sans-serif',
    script: 'arabic',
    source: 'bundled'
  },
  {
    id: 'tajawal',
    label: 'Tajawal (Arabic)',
    family: 'Tajawal, sans-serif',
    script: 'arabic',
    source: 'bundled'
  },
  {
    id: 'amiri',
    label: 'Amiri (Arabic serif)',
    family: 'Amiri, serif',
    script: 'arabic',
    source: 'bundled'
  },
  {
    id: 'noto-sans-arabic',
    label: 'Noto Sans Arabic',
    family: '"Noto Sans Arabic", sans-serif',
    script: 'arabic',
    source: 'bundled'
  },
  {
    id: 'reem-kufi',
    label: 'Reem Kufi',
    family: '"Reem Kufi", sans-serif',
    script: 'arabic',
    source: 'bundled'
  }
]

export const SCRIPT_LABELS: Record<FontScript, string> = {
  latin: 'Sans / Serif',
  arabic: 'Arabic',
  mono: 'Monospace',
  display: 'Display & Handwriting',
  system: 'System'
}

export const SCRIPT_ORDER: FontScript[] = ['latin', 'arabic', 'display', 'mono', 'system']

export const FONT_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32, 40, 48, 56, 64, 72, 96]

export const MIN_FONT_SIZE = 6
export const MAX_FONT_SIZE = 240

export function clampFontSize(value: number): number {
  if (!Number.isFinite(value)) return 17
  return Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, Math.round(value)))
}

export function quoteFamily(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return ''
  if (/^["'].*["']$/.test(trimmed)) return trimmed
  if (/[\s,]/.test(trimmed)) return `"${trimmed.replace(/"/g, '\\"')}"`
  return trimmed
}

export function buildSystemFamilyStack(name: string): string {
  return `${quoteFamily(name)}, system-ui, sans-serif`
}

export function findFontByFamily(family: string | undefined): FontOption | undefined {
  if (!family) return undefined
  return FONT_OPTIONS.find((f) => f.family === family)
}

/**
 * Resolve a stored font value (which can be a label, an id, or a full family stack)
 * back to a CSS-ready font-family string. Returns `undefined` for empty input.
 */
export function findFontFamilyByValue(value: string): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const opt =
    findFontByFamily(trimmed) ??
    FONT_OPTIONS.find(
      (f) =>
        f.id === trimmed ||
        f.id.toLowerCase() === trimmed.toLowerCase() ||
        f.label.toLowerCase().startsWith(trimmed.toLowerCase())
    )
  if (opt) return opt.family
  if (trimmed.includes(',') || trimmed.includes('"') || trimmed.includes("'")) return trimmed
  return `"${trimmed}", system-ui, sans-serif`
}

export const COLOR_SWATCHES = [
  '#e7e7ee',
  '#a0a0b0',
  '#a78bfa',
  '#7c5cff',
  '#60a5fa',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#f87171',
  '#f472b6',
  '#22d3ee',
  '#a3e635'
]

export const HIGHLIGHT_SWATCHES = [
  '#a78bfa44',
  '#fbbf2444',
  '#34d39944',
  '#60a5fa44',
  '#fb718544',
  '#f472b644'
]
