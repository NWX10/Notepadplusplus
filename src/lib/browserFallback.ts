import type {
  AppSettings,
  FolderMeta,
  IpcApi,
  LibraryIndex,
  OverlayDoc,
  ScriptDoc,
  ScriptId,
  ScriptMeta,
  SaveAssetResult
} from '@shared/types'
import { plainTextWordCount } from '@shared/wordCount'
import { base64ToBytes } from './binary'
import { uid } from './utils'

const KEY_INDEX = 'npp.library.index'
const KEY_SETTINGS = 'npp.settings'
const KEY_DOC = (id: ScriptId): string => `npp.script.${id}`
const KEY_OVERLAY = (id: ScriptId): string => `npp.overlay.${id}`
const KEY_ASSETS = (id: ScriptId): string => `npp.assets.${id}`

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJSON(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be full or disabled; ignore in browser preview mode.
  }
}

function getIndex(): LibraryIndex {
  return readJSON<LibraryIndex>(KEY_INDEX, { folders: [], scripts: [] })
}

function setIndex(index: LibraryIndex): void {
  writeJSON(KEY_INDEX, index)
}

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

function getSettings(): AppSettings {
  const stored = readJSON<Partial<AppSettings>>(KEY_SETTINGS, {})
  return { ...DEFAULTS, ...stored }
}

function setSettings(patch: Partial<AppSettings>): AppSettings {
  const next = { ...getSettings(), ...patch }
  writeJSON(KEY_SETTINGS, next)
  return next
}

function makeEmptyDoc(): unknown {
  return {
    type: 'doc',
    content: [
      {
        type: 'paragraph'
      }
    ]
  }
}

function downloadBlob(filename: string, blob: Blob): string {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return `Downloaded as ${filename}`
}

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.style.display = 'none'
    input.onchange = () => {
      const f = input.files?.[0] ?? null
      document.body.removeChild(input)
      resolve(f)
    }
    document.body.appendChild(input)
    input.click()
    setTimeout(() => {
      if (document.body.contains(input)) {
        document.body.removeChild(input)
        resolve(null)
      }
    }, 60_000)
  })
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.readAsText(file)
  })
}

function inferFormat(name: string): 'md' | 'txt' | 'html' {
  const n = name.toLowerCase()
  if (n.endsWith('.md') || n.endsWith('.markdown')) return 'md'
  if (n.endsWith('.html') || n.endsWith('.htm')) return 'html'
  return 'txt'
}

function trimExt(name: string): string {
  return name.replace(/\.[^.]+$/, '').trim() || 'Untitled'
}

const browserApi: IpcApi = {
  library: {
    async list(): Promise<LibraryIndex> {
      return getIndex()
    },
    async createScript({ title, folderId }) {
      const now = Date.now()
      const meta: ScriptMeta = {
        id: uid('s'),
        title: title?.trim() || 'Untitled',
        folderId: folderId ?? null,
        createdAt: now,
        updatedAt: now,
        language: 'auto',
        wordCount: 0
      }
      const idx = getIndex()
      idx.scripts.unshift(meta)
      setIndex(idx)
      writeJSON(KEY_DOC(meta.id), { meta, content: makeEmptyDoc(), overlay: null })
      return meta
    },
    async renameScript({ id, title }) {
      const idx = getIndex()
      const cur = idx.scripts.find((s) => s.id === id)
      if (!cur) throw new Error('Script not found')
      cur.title = title.trim() || 'Untitled'
      cur.updatedAt = Date.now()
      setIndex(idx)
      const doc = readJSON<ScriptDoc | null>(KEY_DOC(id), null)
      if (doc) {
        doc.meta = cur
        writeJSON(KEY_DOC(id), doc)
      }
      return cur
    },
    async deleteScript({ id }) {
      const idx = getIndex()
      idx.scripts = idx.scripts.filter((s) => s.id !== id)
      setIndex(idx)
      try {
        window.localStorage.removeItem(KEY_DOC(id))
        window.localStorage.removeItem(KEY_OVERLAY(id))
        window.localStorage.removeItem(KEY_ASSETS(id))
      } catch {
        // ignore
      }
    },
    async moveScript({ id, folderId }) {
      const idx = getIndex()
      const cur = idx.scripts.find((s) => s.id === id)
      if (!cur) throw new Error('Script not found')
      cur.folderId = folderId
      cur.updatedAt = Date.now()
      setIndex(idx)
      return cur
    },
    async createFolder({ name, parentId }) {
      const folder: FolderMeta = {
        id: uid('f'),
        name: name.trim() || 'New folder',
        parentId: parentId ?? null,
        createdAt: Date.now()
      }
      const idx = getIndex()
      idx.folders.push(folder)
      setIndex(idx)
      return folder
    },
    async renameFolder({ id, name }) {
      const idx = getIndex()
      const cur = idx.folders.find((f) => f.id === id)
      if (!cur) throw new Error('Folder not found')
      cur.name = name.trim() || 'Folder'
      setIndex(idx)
      return cur
    },
    async deleteFolder({ id }) {
      const idx = getIndex()
      idx.folders = idx.folders.filter((f) => f.id !== id)
      idx.scripts = idx.scripts.map((s) => (s.folderId === id ? { ...s, folderId: null } : s))
      setIndex(idx)
    },
    async revealLibrary() {
      // No filesystem in browser mode.
    }
  },
  files: {
    async readScript({ id }) {
      const idx = getIndex()
      const meta = idx.scripts.find((s) => s.id === id)
      if (!meta) throw new Error('Script not found')
      const stored = readJSON<{ meta: ScriptMeta; content: unknown; overlay: OverlayDoc | null } | null>(
        KEY_DOC(id),
        null
      )
      return {
        id,
        meta,
        content: stored?.content ?? makeEmptyDoc(),
        overlay: stored?.overlay ?? null
      }
    },
    async writeScript({ id, content, meta }) {
      const idx = getIndex()
      const cur = idx.scripts.find((s) => s.id === id)
      if (!cur) throw new Error('Script not found')
      if (meta?.title !== undefined) cur.title = meta.title.trim() || 'Untitled'
      if (meta?.language !== undefined) cur.language = meta.language
      if (meta?.wordGoal !== undefined) cur.wordGoal = meta.wordGoal
      if (meta?.tags !== undefined) cur.tags = meta.tags
      cur.wordCount = plainTextWordCount(content)
      cur.updatedAt = Date.now()
      setIndex(idx)
      const existing = readJSON<{ meta: ScriptMeta; content: unknown; overlay: OverlayDoc | null } | null>(
        KEY_DOC(id),
        null
      )
      writeJSON(KEY_DOC(id), {
        meta: cur,
        content,
        overlay: existing?.overlay ?? null
      })
      return cur
    },
    async writeOverlay({ id, overlay }) {
      const existing = readJSON<{ meta: ScriptMeta; content: unknown; overlay: OverlayDoc | null } | null>(
        KEY_DOC(id),
        null
      )
      if (existing) {
        existing.overlay = overlay
        writeJSON(KEY_DOC(id), existing)
      }
      writeJSON(KEY_OVERLAY(id), overlay)
    },
    async saveAsset({ id, bytesBase64, ext }) {
      const filename = `asset-${Date.now()}.${ext.replace(/^\./, '')}`
      const url = `data:image/${ext};base64,${bytesBase64}`
      const list = readJSON<SaveAssetResult[]>(KEY_ASSETS(id), [])
      const result: SaveAssetResult = { url, filename, bytes: bytesBase64.length }
      list.push(result)
      writeJSON(KEY_ASSETS(id), list)
      return result
    },
    async listAssets({ id }) {
      return readJSON<SaveAssetResult[]>(KEY_ASSETS(id), [])
    },
    async exportScript({ format, contents, defaultName }) {
      const ext = format === 'md' ? 'md' : format === 'html' ? 'html' : 'txt'
      const mime =
        format === 'md' ? 'text/markdown' : format === 'html' ? 'text/html' : 'text/plain'
      const safeName = (defaultName || 'script').replace(/[^a-zA-Z0-9-_ .]/g, '-').slice(0, 80)
      const filename = `${safeName}.${ext}`
      const blob = new Blob([contents], { type: `${mime};charset=utf-8` })
      const savedTo = downloadBlob(filename, blob)
      return { savedTo }
    },
    async importScript() {
      const file = await pickFile('.md,.markdown,.txt,.html,.htm,text/*')
      if (!file) return null
      const text = await readFileAsText(file)
      return {
        title: trimExt(file.name),
        content: text,
        format: inferFormat(file.name)
      }
    },
    async saveImage({ defaultName, bytesBase64 }) {
      const safeName = defaultName.replace(/[^a-zA-Z0-9-_ .]/g, '-').slice(0, 80) || 'sketch.png'
      const bytes = base64ToBytes(bytesBase64)
      const copy = new ArrayBuffer(bytes.byteLength)
      new Uint8Array(copy).set(bytes)
      const blob = new Blob([copy], { type: 'image/png' })
      const savedTo = downloadBlob(safeName, blob)
      return { savedTo }
    }
  },
  clipboard: {
    async readImage() {
      return null
    }
  },
  settings: {
    async get() {
      return getSettings()
    },
    async set(patch) {
      return setSettings(patch)
    },
    async pickLibraryFolder() {
      return null
    }
  },
  app: {
    async openExternal(url) {
      window.open(url, '_blank', 'noopener,noreferrer')
    },
    async minimize() {
      // No-op in browser
    },
    async maximizeToggle() {
      // No-op in browser
    },
    async close() {
      // No-op in browser
    },
    async isMaximized() {
      return false
    }
  },
  media: {
    async command() {
      return { ok: false, error: 'Media controls require the desktop app' }
    },
    async getStatus() {
      return { hasSession: false, supported: false }
    }
  },
  images: {
    async search({ query, provider }) {
      const inDesktop =
        typeof window !== 'undefined' && Boolean((window as unknown as { api?: unknown }).api)
      const error = inDesktop
        ? 'Image search needs an app restart to load (preload script was updated). Close the window and reopen the app.'
        : 'Image search requires the desktop app (browser CORS restrictions).'
      return {
        ok: false,
        results: [],
        provider,
        query,
        tookMs: 0,
        error
      }
    },
    async reverseSearch({ imageUrl }) {
      const inDesktop =
        typeof window !== 'undefined' && Boolean((window as unknown as { api?: unknown }).api)
      const error = inDesktop
        ? 'Reverse image search needs an app restart to load (preload was updated). Close and reopen the window.'
        : 'Reverse image search requires the desktop app.'
      return {
        ok: false,
        results: [],
        query: imageUrl ?? '',
        tookMs: 0,
        error
      }
    },
    async download({ url }) {
      return {
        url,
        filename: `external-image-${Date.now()}`,
        bytes: 0
      }
    }
  },
  pdf: {
    async importFromDisk() {
      throw new Error('PDF import requires the desktop app. Please use the installed Notepad++ Creator.')
    },
    async importFromBytes() {
      throw new Error('PDF import requires the desktop app.')
    },
    async createBlank({ title, folderId }) {
      const now = Date.now()
      const meta: ScriptMeta = {
        id: uid('pdf'),
        title: title?.trim() || 'New PDF',
        folderId: folderId ?? null,
        createdAt: now,
        updatedAt: now,
        language: 'auto',
        wordCount: 0,
        kind: 'pdf',
        pdfPageCount: 1
      }
      const idx = getIndex()
      idx.scripts.unshift(meta)
      setIndex(idx)
      return meta
    },
    async read({ id }) {
      const idx = getIndex()
      const meta = idx.scripts.find((s) => s.id === id)
      if (!meta) throw new Error('PDF not found')
      return {
        id,
        meta,
        annotations: { pages: {} },
        fileUrl: '',
        bytesBase64: '',
        pageCount: meta.pdfPageCount ?? 1
      }
    },
    async writeAnnotations() {
      // No-op in browser
    },
    async addPage({ id }) {
      const idx = getIndex()
      const meta = idx.scripts.find((s) => s.id === id)
      if (!meta) throw new Error('PDF not found')
      meta.pdfPageCount = (meta.pdfPageCount ?? 1) + 1
      meta.updatedAt = Date.now()
      setIndex(idx)
      return { pageCount: meta.pdfPageCount }
    },
    async deletePage({ id }) {
      const idx = getIndex()
      const meta = idx.scripts.find((s) => s.id === id)
      if (!meta) throw new Error('PDF not found')
      meta.pdfPageCount = Math.max(1, (meta.pdfPageCount ?? 1) - 1)
      meta.updatedAt = Date.now()
      setIndex(idx)
      return { pageCount: meta.pdfPageCount }
    },
    async movePage({ id }) {
      const idx = getIndex()
      const meta = idx.scripts.find((s) => s.id === id)
      if (!meta) throw new Error('PDF not found')
      return { pageCount: meta.pdfPageCount ?? 1 }
    },
    async exportFlattened() {
      throw new Error('PDF export requires the desktop app')
    }
  }
}

export default browserApi
