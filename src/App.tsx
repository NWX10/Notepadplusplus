import { lazy, Suspense } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import { TitleBar } from '@/components/shell/TitleBar'
import { Sidebar } from '@/components/shell/Sidebar'
import { TabBar } from '@/components/shell/TabBar'
import { StatusBar } from '@/components/shell/StatusBar'
import { Toolbar } from '@/components/editor/Toolbar'
import { EditorComponent } from '@/components/editor/Editor'
import { EmptyState } from '@/components/shell/EmptyState'
import { Toaster } from '@/components/ui/Toaster'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

import { variants } from '@/lib/animations'
import { useOnceOpened } from '@/hooks/useOnceOpened'
import { useAppState } from '@/hooks/useAppState'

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
  const {
    editor,
    activeTab,
    settings,
    fontFamily,
    sidebarVisible,
    dragActive,

    focusMode,
    penMode,
    setPenMode,
    findMode,
    setFindMode,
    grammarOpen,
    setGrammarOpen,
    translateOpen,
    setTranslateOpen,
    imageSearchOpen,
    imageSearchSeed,
    setImageSearchOpen,
    settingsOpen,
    setSettingsOpen,
    shortcutsOpen,
    setShortcutsOpen,
    commandOpen,
    setCommandOpen,
    switcherOpen,
    setSwitcherOpen,

    onEditorReady,
    onContentChange,
    onOverlayChange,

    closeTabWithPersist,
    closeAllTabsWithPersist,
  } = useAppState()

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
              <Sidebar activeEditor={editor} closeTabPersist={closeTabWithPersist} />
            </motion.div>
          )}
        </AnimatePresence>
        <main className="flex-1 flex flex-col min-w-0 relative bg-bg">
          {!focusMode && <TabBar onCloseTab={closeTabWithPersist} />}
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
                        onClose={() => setGrammarOpen(false)}
                      />
                    </Suspense>
                  )}
                  {translateMounted && (
                    <Suspense fallback={null}>
                      <TranslatePanel
                        editor={editor}
                        open={translateOpen}
                        onClose={() => setTranslateOpen(false)}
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
            closeTabPersist={closeTabWithPersist}
            closeAllTabsPersist={closeAllTabsWithPersist}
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
