import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Editor } from '@tiptap/react'

import { TitleBar } from '@/components/shell/TitleBar'
import { Sidebar } from '@/components/shell/Sidebar'
import { TabBar } from '@/components/shell/TabBar'
import { StatusBar } from '@/components/shell/StatusBar'
import { Toolbar } from '@/components/editor/Toolbar'
import { EditorComponent } from '@/components/editor/Editor'
import { EmptyState } from '@/components/shell/EmptyState'
import { Toaster } from '@/components/ui/Toaster'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

import { useSettingsStore } from '@/store/settings'
import { useTabsStore } from '@/store/tabs'
import { useEditorPanels } from '@/store/editor'
import { useLibraryStore } from '@/store/library'
import { ipc } from '@/lib/ipc'
import { variants } from '@/lib/animations'
import { toast } from '@/store/toasts'
import { fileToDoc } from '@/lib/import'
import { findFontFamilyByValue } from '@/lib/fonts'
import { applyAccent } from '@/lib/theme'

import { useAutoSave } from '@/hooks/useAutoSave'
import { useGlobalShortcuts } from '@/hooks/useGlobalShortcuts'
import { usePdfFileDrop } from '@/hooks/usePdfFileDrop'
import { useOnceOpened } from '@/hooks/useOnceOpened'

import type { OverlayDoc } from '@shared/types'

// Heavy panels and overlays — loaded only when first opened to keep first paint snappy.
const DrawingOverlay = lazy(() =>
  import('@/components/editor/DrawingOverlay').then((m) => ({ default: m.DrawingOverlay }))
)
const GrammarPanel = lazy(() =>
  import('@/components/grammar/GrammarPanel').then((m) => ({ default: m.GrammarPanel }))
)
const TranslatePanel = lazy(() =>
  import('@/components/translate/TranslatePanel').then((m) => ({ default: m.TranslatePanel }))
)
const ImageSearchPanel = lazy(() =>
  import('@/components/images/ImageSearchPanel').then((m) => ({ default: m.ImageSearchPanel }))
)
const PdfViewer = lazy(() =>
  import('@/components/pdf/PdfViewer').then((m) => ({ default: m.PdfViewer }))
)
const SettingsModal = lazy(() =>
  import('@/components/settings/SettingsModal').then((m) => ({ default: m.SettingsModal }))
)
const FindReplacePanel = lazy(() =>
  import('@/components/editor/FindReplacePanel').then((m) => ({ default: m.FindReplacePanel }))
)
const ShortcutsOverlay = lazy(() =>
  import('@/components/help/ShortcutsOverlay').then((m) => ({ default: m.ShortcutsOverlay }))
)
const AppCommandPalette = lazy(() =>
  import('@/components/palette/AppCommandPalette').then((m) => ({ default: m.AppCommandPalette }))
)
const QuickSwitcher = lazy(() =>
  import('@/components/palette/QuickSwitcher').then((m) => ({ default: m.QuickSwitcher }))
)

export default function App(): JSX.Element {
  const loadSettings = useSettingsStore((s) => s.load)
  const settings = useSettingsStore((s) => s.settings)
  const updateSettings = useSettingsStore((s) => s.update)
  const loadLibrary = useLibraryStore((s) => s.load)
  const createScript = useLibraryStore((s) => s.createScript)
  const createFolder = useLibraryStore((s) => s.createFolder)

  const tabs = useTabsStore((s) => s.tabs)
  const activeId = useTabsStore((s) => s.activeId)
  const updateContent = useTabsStore((s) => s.updateContent)
  const updateOverlay = useTabsStore((s) => s.updateOverlay)
  const openTab = useTabsStore((s) => s.open)
  const closeTab = useTabsStore((s) => s.close)
  const setActiveTab = useTabsStore((s) => s.setActive)

  const grammarOpen = useEditorPanels((s) => s.grammarOpen)
  const translateOpen = useEditorPanels((s) => s.translateOpen)
  const settingsOpen = useEditorPanels((s) => s.settingsOpen)
  const setSettingsOpen = useEditorPanels((s) => s.setSettingsOpen)
  const penMode = useEditorPanels((s) => s.penMode)
  const focusMode = useEditorPanels((s) => s.focusMode)
  const setPenMode = useEditorPanels((s) => s.setPenMode)
  const commandOpen = useEditorPanels((s) => s.commandOpen)
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen)
  const switcherOpen = useEditorPanels((s) => s.switcherOpen)
  const setSwitcherOpen = useEditorPanels((s) => s.setSwitcherOpen)
  const shortcutsOpen = useEditorPanels((s) => s.shortcutsOpen)
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen)
  const findMode = useEditorPanels((s) => s.findMode)
  const setFindMode = useEditorPanels((s) => s.setFindMode)
  const imageSearchOpen = useEditorPanels((s) => s.imageSearchOpen)
  const imageSearchSeed = useEditorPanels((s) => s.imageSearchSeed)
  const setImageSearchOpen = useEditorPanels((s) => s.setImageSearchOpen)
  const togglePenMode = useEditorPanels((s) => s.togglePenMode)

  const [editor, setEditor] = useState<Editor | null>(null)
  const editorsByTab = useRef<Map<string, Editor>>(new Map())

  useEffect(() => {
    void loadSettings()
    void loadLibrary()
  }, [loadSettings, loadLibrary])

  const activeTab = useMemo(() => tabs.find((t) => t.id === activeId) ?? null, [tabs, activeId])

  useEffect(() => {
    setEditor(null)
  }, [activeTab?.id])

  // Drop stale per-tab editor refs when tabs are closed.
  useEffect(() => {
    const liveIds = new Set(tabs.map((t) => t.id))
    for (const id of Array.from(editorsByTab.current.keys())) {
      if (!liveIds.has(id)) editorsByTab.current.delete(id)
    }
  }, [tabs])

  const tabIds = useMemo(() => tabs.map((t) => t.id), [tabs])
  const autoSaveDebounceMs = settings?.autoSaveDebounceMs ?? 600
  const { saveContent, scheduleContent, scheduleOverlay } = useAutoSave(autoSaveDebounceMs, tabIds)

  // Pen mode toggle from anywhere (e.g. status bar)
  useEffect(() => {
    const onPenToggle = (): void => togglePenMode()
    window.addEventListener('app:togglePen', onPenToggle)
    return () => window.removeEventListener('app:togglePen', onPenToggle)
  }, [togglePenMode])

  const cycleTab = useCallback(
    (delta: number) => {
      if (tabs.length === 0) return
      const idx = tabs.findIndex((t) => t.id === activeId)
      const next = (idx + delta + tabs.length) % tabs.length
      setActiveTab(tabs[next].id)
    },
    [tabs, activeId, setActiveTab]
  )

  const newScriptHandler = useCallback(async () => {
    const meta = await createScript({})
    await openTab(meta.id)
  }, [createScript, openTab])

  const newFolderHandler = useCallback(async () => {
    const meta = await createFolder({ name: 'New Folder' })
    window.dispatchEvent(new CustomEvent('app:focusFolder', { detail: { id: meta.id } }))
    toast.success('Folder created', 'Double-click to rename it')
  }, [createFolder])

  const importHandler = useCallback(async () => {
    const r = await ipc.files.importScript()
    if (!r) return
    const doc = fileToDoc(r.content, r.format)
    const meta = await createScript({ title: r.title })
    await ipc.files.writeScript({ id: meta.id, content: doc, meta: { title: r.title } })
    await openTab(meta.id)
    toast.success('Imported', r.title)
  }, [createScript, openTab])

  const dragActive = usePdfFileDrop()

  useGlobalShortcuts({
    editor,
    activeTab,
    cycleTab,
    closeTab,
    saveContent,
    newScript: () => void newScriptHandler(),
    newFolder: () => void newFolderHandler(),
    importScript: () => void importHandler()
  })

  useEffect(() => {
    if (!settings) return
    applyAccent(settings.themeAccent)
  }, [settings])

  const onEditorReady = useCallback(
    (ed: Editor) => {
      if (!activeTab) return
      editorsByTab.current.set(activeTab.id, ed)
      setEditor(ed)
    },
    [activeTab?.id]
  )

  const onContentChange = useCallback(
    (content: unknown) => {
      if (!activeTab) return
      updateContent(activeTab.id, content)
      scheduleContent(activeTab.id, content)
    },
    [activeTab?.id, scheduleContent, updateContent]
  )

  const onOverlayChange = useCallback(
    (overlay: OverlayDoc | null) => {
      if (!activeTab) return
      updateOverlay(activeTab.id, overlay)
      scheduleOverlay(activeTab.id, overlay)
    },
    [activeTab?.id, scheduleOverlay, updateOverlay]
  )

  const fontFamily = useMemo(() => {
    if (!settings) return undefined
    return findFontFamilyByValue(settings.defaultFont)
  }, [settings])

  const sidebarVisible = !focusMode && (settings?.showSidebar ?? true)

  // Lazy-load heavy panels on first open and keep them mounted afterwards
  // so their close/exit animations still play.
  const drawingMounted = useOnceOpened(penMode)
  const findMounted = useOnceOpened(findMode !== null)
  const grammarMounted = useOnceOpened(grammarOpen)
  const translateMounted = useOnceOpened(translateOpen)
  const imageSearchMounted = useOnceOpened(imageSearchOpen)
  const settingsMounted = useOnceOpened(settingsOpen)
  const shortcutsMounted = useOnceOpened(shortcutsOpen)
  const commandMounted = useOnceOpened(commandOpen)
  const switcherMounted = useOnceOpened(switcherOpen)

  return (
    <div className="h-full w-full flex flex-col bg-bg text-text">
      <TitleBar />
      <div className="flex-1 flex min-h-0">
        <AnimatePresence initial={false}>
          {sidebarVisible && (
            <motion.div
              key="sidebar"
              variants={variants.slideLeft}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="flex-shrink-0"
            >
              <Sidebar activeEditor={editor} />
            </motion.div>
          )}
        </AnimatePresence>
        <main className="flex-1 flex flex-col min-w-0 relative bg-bg">
          {!focusMode && <TabBar />}
          {activeTab && activeTab.meta.kind !== 'pdf' && !focusMode && <Toolbar editor={editor} />}
          <div className="flex-1 relative min-h-0">
            {activeTab ? (
              activeTab.meta.kind === 'pdf' ? (
                <Suspense fallback={<PaneLoading label="Opening PDF…" />}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab.id}
                      variants={variants.tabSwitch}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      transition={{ duration: 0.18 }}
                      className="absolute inset-0"
                    >
                      <PdfViewer scriptId={activeTab.id} title={activeTab.meta.title} />
                    </motion.div>
                  </AnimatePresence>
                </Suspense>
              ) : (
                <>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab.id}
                      variants={variants.tabSwitch}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      transition={{ duration: 0.18 }}
                      className="absolute inset-0"
                    >
                      <EditorComponent
                        scriptId={activeTab.id}
                        initialContent={activeTab.content}
                        onChange={onContentChange}
                        onEditorReady={onEditorReady}
                        defaultFontFamily={fontFamily}
                        defaultFontSizePx={settings?.defaultFontSize}
                        spellcheck={settings?.spellcheckEnabled ?? false}
                        pageWidthPx={settings?.pageWidth ?? 840}
                        lineHeight={settings?.defaultLineHeight ?? 1.7}
                      />
                    </motion.div>
                  </AnimatePresence>
                  {(drawingMounted || activeTab.overlay) && (
                    <Suspense fallback={null}>
                      <DrawingOverlay
                        key={activeTab.id}
                        active={penMode}
                        initial={activeTab.overlay}
                        onChange={onOverlayChange}
                        onExit={() => setPenMode(false)}
                      />
                    </Suspense>
                  )}
                  {findMounted && (
                    <Suspense fallback={null}>
                      <FindReplacePanel
                        editor={editor}
                        open={findMode !== null}
                        mode={findMode ?? 'find'}
                        onClose={() => setFindMode(null)}
                      />
                    </Suspense>
                  )}
                  {grammarMounted && (
                    <Suspense fallback={null}>
                      <GrammarPanel
                        editor={editor}
                        open={grammarOpen}
                        onClose={() => useEditorPanels.setState({ grammarOpen: false })}
                      />
                    </Suspense>
                  )}
                  {translateMounted && (
                    <Suspense fallback={null}>
                      <TranslatePanel
                        editor={editor}
                        open={translateOpen}
                        onClose={() => useEditorPanels.setState({ translateOpen: false })}
                      />
                    </Suspense>
                  )}
                  {imageSearchMounted && (
                    <Suspense fallback={null}>
                      <ImageSearchPanel
                        editor={editor}
                        open={imageSearchOpen}
                        initialQuery={imageSearchSeed}
                        onClose={() => setImageSearchOpen(false)}
                      />
                    </Suspense>
                  )}
                </>
              )
            ) : (
              <EmptyState />
            )}
          </div>
        </main>
      </div>
      <StatusBar />
      {settingsMounted && (
        <Suspense fallback={null}>
          <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </Suspense>
      )}
      {shortcutsMounted && (
        <Suspense fallback={null}>
          <ShortcutsOverlay open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        </Suspense>
      )}
      {commandMounted && (
        <Suspense fallback={null}>
          <AppCommandPalette
            open={commandOpen}
            onClose={() => setCommandOpen(false)}
            editor={editor}
          />
        </Suspense>
      )}
      {switcherMounted && (
        <Suspense fallback={null}>
          <QuickSwitcher open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
        </Suspense>
      )}
      <Toaster />
      <ConfirmDialog />
      <AnimatePresence>
        {dragActive && (
          <motion.div
            key="drop-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center bg-bg/70 backdrop-blur-sm"
          >
            <div className="rounded-2xl border-2 border-dashed border-accent/70 bg-surface-2/95 px-12 py-10 shadow-glow text-center">
              <div className="text-2xl font-display font-semibold mb-2 text-text">
                Drop a PDF to open it
              </div>
              <div className="text-sm text-text-dim">
                Annotate, highlight, and study any PDF file
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function PaneLoading({ label }: { label: string }): JSX.Element {
  return (
    <div className="absolute inset-0 flex items-center justify-center text-text-mute text-sm">
      <div className="flex items-center gap-3">
        <div className="h-4 w-4 rounded-full border-2 border-accent/40 border-t-accent animate-spin" />
        <span>{label}</span>
      </div>
    </div>
  )
}

