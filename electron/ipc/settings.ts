import { ipcMain, dialog } from 'electron'
import Store from 'electron-store'
import { CHANNELS } from '../../src/shared/channels'
import type { AppSettings } from '../../src/shared/types'
import { ensureLibraryRoot, getDefaultLibraryRoot, setLibraryRoot } from './paths'

const DEFAULTS: AppSettings = {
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

export const SETTINGS_DEFAULTS: AppSettings = DEFAULTS

let store: Store<AppSettings> | null = null

function getStore(): Store<AppSettings> {
  if (!store) {
    store = new Store<AppSettings>({
      name: 'settings',
      defaults: DEFAULTS,
      clearInvalidConfig: true
    })
  }
  return store
}

export async function getSettings(): Promise<AppSettings> {
  const s = getStore()
  const out = { ...DEFAULTS } as unknown as Record<string, unknown>
  for (const key of Object.keys(DEFAULTS) as (keyof AppSettings)[]) {
    const value = s.get(key)
    if (value !== undefined) out[key as string] = value as unknown
  }
  return out as unknown as AppSettings
}

export function registerSettingsHandlers(): void {
  ipcMain.handle(CHANNELS.settings.get, async (): Promise<AppSettings> => {
    return getSettings()
  })

  ipcMain.handle(
    CHANNELS.settings.set,
    async (_event, input: Partial<AppSettings>): Promise<AppSettings> => {
      const s = getStore()
      for (const [key, value] of Object.entries(input)) {
        s.set(key as keyof AppSettings, value as never)
      }
      const updated = await getSettings()
      if (input.libraryPath !== undefined) {
        await ensureLibraryRoot(updated.libraryPath ?? getDefaultLibraryRoot())
        setLibraryRoot(updated.libraryPath ?? getDefaultLibraryRoot())
      }
      return updated
    }
  )

  ipcMain.handle(CHANNELS.settings.pickLibraryFolder, async (): Promise<string | null> => {
    const result = await dialog.showOpenDialog({
      title: 'Choose library folder',
      properties: ['openDirectory', 'createDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })
}
