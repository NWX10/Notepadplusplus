import { create } from 'zustand'
import { ipc } from '@/lib/ipc'
import type { AppSettings } from '@shared/types'

export const SETTINGS_DEFAULTS: AppSettings = {
  themeAccent: '#a78bfa',
  themePreset: 'midnight',
  defaultFont: 'Inter',
  defaultFontSize: 17,
  defaultLineHeight: 1.7,
  pageWidth: 840,
  spellcheckEnabled: false,
  autoRtlDetect: true,
  autoSaveDebounceMs: 600,
  languageToolEnabled: true,
  languageToolEndpoint: 'https://api.languagetool.org',
  languageToolApiKey: '',
  languageToolUsername: '',
  googleTranslateApiKey: '',
  defaultTargetLanguage: 'en',
  libraryPath: null,
  showSidebar: true,
  sidebarCollapsed: false,
  uiAnimationsEnabled: true,
  dailyWordGoal: 500,
  showWordCount: true,
  showReadingTime: true,
  pinnedIds: [],
  penColor: '#a78bfa',
  penSize: 3,
  penSmoothing: 0.6,
  penPressureSensitive: true,
  penShowOverlays: true,
  eraserSize: 18
}

function withDefaults(s: Partial<AppSettings> | null | undefined): AppSettings {
  return { ...SETTINGS_DEFAULTS, ...(s ?? {}) } as AppSettings
}

interface SettingsState {
  settings: AppSettings | null
  loading: boolean
  load(): Promise<void>
  update(input: Partial<AppSettings>): Promise<void>
  togglePinned(id: string): Promise<void>
  reset(): Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  loading: false,
  async load() {
    if (get().settings || get().loading) return
    set({ loading: true })
    try {
      const settings = await ipc.settings.get()
      set({ settings: withDefaults(settings), loading: false })
    } catch {
      set({ settings: SETTINGS_DEFAULTS, loading: false })
    }
  },
  async update(input) {
    const next = withDefaults({ ...(get().settings ?? {}), ...input })
    set({ settings: next })
    try {
      const updated = await ipc.settings.set(input)
      set({ settings: withDefaults(updated) })
    } catch {
      // keep the optimistic update
    }
  },
  async togglePinned(id) {
    const cur = get().settings ?? SETTINGS_DEFAULTS
    const ids = cur.pinnedIds ?? []
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    await get().update({ pinnedIds: next })
  },
  async reset() {
    await get().update(SETTINGS_DEFAULTS)
  }
}))
