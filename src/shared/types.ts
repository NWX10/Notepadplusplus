export type ScriptId = string

export type DocumentKind = 'script' | 'pdf'

export interface ScriptMeta {
  id: ScriptId
  title: string
  folderId: string | null
  createdAt: number
  updatedAt: number
  language: 'en' | 'ar' | 'auto'
  wordCount: number
  pinned?: boolean
  wordGoal?: number
  tags?: string[]
  kind?: DocumentKind
  pdfPath?: string
  pdfPageCount?: number
}

export interface FolderMeta {
  id: string
  name: string
  parentId: string | null
  createdAt: number
}

export interface LibraryIndex {
  folders: FolderMeta[]
  scripts: ScriptMeta[]
}

export interface ScriptDoc {
  id: ScriptId
  meta: ScriptMeta
  content: unknown
  overlay: OverlayDoc | null
}

export interface OverlayStroke {
  points: [number, number, number][]
  color: string
  size: number
}

export interface OverlayDoc {
  width: number
  height: number
  strokes: OverlayStroke[]
}

export interface PdfTextNote {
  id: string
  page: number
  x: number
  y: number
  width: number
  height: number
  text: string
  color: string
  fontSize: number
  background?: string
}

export interface PdfHighlight {
  id: string
  page: number
  x: number
  y: number
  width: number
  height: number
  color: string
  kind: 'highlight' | 'underline' | 'strikethrough'
}

export interface PdfPageAnnotations {
  page: number
  width: number
  height: number
  strokes: OverlayStroke[]
  highlights: PdfHighlight[]
  notes: PdfTextNote[]
}

export interface PdfAnnotations {
  pages: Record<number, PdfPageAnnotations>
}

export interface PdfDoc {
  id: ScriptId
  meta: ScriptMeta
  annotations: PdfAnnotations
  fileUrl: string
  bytesBase64: string
  pageCount: number
}

export interface PdfPageInsertOptions {
  afterPage?: number
  width?: number
  height?: number
}

export interface AppSettings {
  themeAccent: string
  themePreset: string
  defaultFont: string
  defaultFontSize: number
  defaultLineHeight: number
  pageWidth: number
  spellcheckEnabled: boolean
  autoRtlDetect: boolean
  autoSaveDebounceMs: number
  languageToolEnabled: boolean
  languageToolEndpoint: string
  languageToolApiKey: string
  languageToolUsername: string
  googleTranslateApiKey: string
  defaultTargetLanguage: string
  libraryPath: string | null
  showSidebar: boolean
  sidebarCollapsed: boolean
  uiAnimationsEnabled: boolean
  dailyWordGoal: number
  showWordCount: boolean
  showReadingTime: boolean
  pinnedIds: string[]
  penColor: string
  penSize: number
  penSmoothing: number
  penPressureSensitive: boolean
  penShowOverlays: boolean
  eraserSize: number
}

export interface SaveAssetResult {
  url: string
  filename: string
  bytes: number
}

export interface IpcApi {
  library: {
    list(): Promise<LibraryIndex>
    createScript(input: { title?: string; folderId?: string | null }): Promise<ScriptMeta>
    renameScript(input: { id: ScriptId; title: string }): Promise<ScriptMeta>
    deleteScript(input: { id: ScriptId }): Promise<void>
    moveScript(input: { id: ScriptId; folderId: string | null }): Promise<ScriptMeta>
    createFolder(input: { name: string; parentId?: string | null }): Promise<FolderMeta>
    renameFolder(input: { id: string; name: string }): Promise<FolderMeta>
    deleteFolder(input: { id: string }): Promise<void>
    revealLibrary(): Promise<void>
  }
  files: {
    readScript(input: { id: ScriptId }): Promise<ScriptDoc>
    writeScript(input: { id: ScriptId; content: unknown; meta?: Partial<ScriptMeta> }): Promise<ScriptMeta>
    writeOverlay(input: { id: ScriptId; overlay: OverlayDoc | null }): Promise<void>
    saveAsset(input: { id: ScriptId; bytesBase64: string; ext: string }): Promise<SaveAssetResult>
    listAssets(input: { id: ScriptId }): Promise<SaveAssetResult[]>
    exportScript(input: {
      id: ScriptId
      format: 'md' | 'txt' | 'html'
      contents: string
      defaultName?: string
    }): Promise<{ savedTo: string } | null>
    importScript(): Promise<{ title: string; content: string; format: 'md' | 'txt' | 'html' } | null>
    saveImage(input: { defaultName: string; bytesBase64: string }): Promise<{ savedTo: string } | null>
  }
  clipboard: {
    readImage(input: { id: ScriptId }): Promise<SaveAssetResult | null>
  }
  settings: {
    get(): Promise<AppSettings>
    set(input: Partial<AppSettings>): Promise<AppSettings>
    pickLibraryFolder(): Promise<string | null>
  }
  app: {
    openExternal(url: string): Promise<void>
    minimize(): Promise<void>
    maximizeToggle(): Promise<void>
    close(): Promise<void>
    isMaximized(): Promise<boolean>
  }
  media: {
    command(action: MediaCommand): Promise<{ ok: boolean; error?: string }>
    getStatus(): Promise<MediaStatus>
  }
  images: {
    search(input: {
      query: string
      provider: ImageSearchProvider
      limit?: number
    }): Promise<ImageSearchResponse>
    reverseSearch(input: {
      imageUrl?: string
      bytesBase64?: string
      mime?: string
      provider?: ImageSearchProvider
      limit?: number
    }): Promise<ReverseImageSearchResponse>
    download(input: {
      id: ScriptId
      url: string
      sourceUrl?: string
    }): Promise<SaveAssetResult>
  }
  pdf: {
    importFromDisk(input?: { folderId?: string | null }): Promise<ScriptMeta | null>
    importFromBytes(input: {
      bytesBase64: string
      filename: string
      folderId?: string | null
    }): Promise<ScriptMeta>
    createBlank(input: { title?: string; folderId?: string | null }): Promise<ScriptMeta>
    read(input: { id: ScriptId }): Promise<PdfDoc>
    writeAnnotations(input: { id: ScriptId; annotations: PdfAnnotations }): Promise<void>
    addPage(input: { id: ScriptId; afterPage?: number }): Promise<{ pageCount: number }>
    deletePage(input: { id: ScriptId; page: number }): Promise<{ pageCount: number }>
    movePage(input: { id: ScriptId; from: number; to: number }): Promise<{ pageCount: number }>
    exportFlattened(input: { id: ScriptId; defaultName?: string }): Promise<{ savedTo: string } | null>
  }
}

export type ImageSearchProvider = 'pinterest' | 'cosmos' | 'unsplash'

export interface ImageSearchResult {
  id: string
  url: string
  thumbUrl: string
  width?: number
  height?: number
  source: ImageSearchProvider
  sourceUrl?: string
  alt?: string
  author?: string
  authorUrl?: string
}

export interface ImageSearchResponse {
  ok: boolean
  results: ImageSearchResult[]
  provider: ImageSearchProvider
  query: string
  tookMs: number
  error?: string
}

export interface ReverseImageSearchResponse {
  ok: boolean
  results: ImageSearchResult[]
  query: string
  resolvedImageUrl?: string
  tookMs: number
  error?: string
}

export type MediaCommand =
  | 'playPause'
  | 'play'
  | 'pause'
  | 'next'
  | 'previous'
  | 'stop'
  | 'volumeUp'
  | 'volumeDown'
  | 'mute'

export interface MediaStatus {
  hasSession: boolean
  title?: string
  artist?: string
  album?: string
  appId?: string
  status?: 'Playing' | 'Paused' | 'Stopped' | 'Closed' | 'Changing' | 'Opened' | string
  position?: number
  duration?: number
  error?: string
  supported: boolean
}

declare global {
  interface Window {
    api: IpcApi
  }
}
