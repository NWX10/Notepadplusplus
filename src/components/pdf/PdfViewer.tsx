import { Loader2 } from 'lucide-react'
import type { ScriptId } from '@shared/types'
import { PdfPage } from './PdfPage'
import { PdfToolbar } from './PdfToolbar'
import { PdfStatusBar } from './PdfStatusBar'
import { usePdfKeyboard } from './usePdfKeyboard'
import { usePdfViewer } from './usePdfViewer'

interface PdfViewerProps {
  scriptId: ScriptId
  title: string
}

export function PdfViewer({ scriptId, title }: PdfViewerProps): JSX.Element {
  const {
    pdfDoc,
    doc,
    error,
    loading,
    annotations,
    currentPage,
    setCurrentPage,
    pageCount,
    scale,
    busy,
    toolSettings,
    setToolSettings,
    containerRef,
    pageRefs,
    goToPage,
    setTool,
    fitToWidth,
    zoomIn,
    zoomOut,
    addPage,
    deletePage,
    exportFlattened,
    saveNow,
    onPageChange
  } = usePdfViewer({ scriptId, title })

  usePdfKeyboard({
    containerRef,
    zoomIn,
    zoomOut,
    fitToWidth,
    goToPage,
    saveNow,
    setTool,
    currentPage,
    pageCount
  })

  return (
    <div className="pdf-viewer-root flex h-full w-full flex-col bg-bg/80">
      <PdfToolbar
        toolSettings={toolSettings}
        setToolSettings={setToolSettings}
        setTool={setTool}
        currentPage={currentPage}
        pageCount={pageCount}
        scale={scale}
        busy={busy}
        onGoToPage={goToPage}
        onSetCurrentPage={setCurrentPage}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onFitToWidth={fitToWidth}
        onAddPage={() => void addPage()}
        onDeletePage={() => void deletePage()}
        onSaveNow={() => void saveNow()}
        onExportFlattened={() => void exportFlattened()}
      />

      <div ref={containerRef} className="relative flex-1 overflow-auto">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg/40 backdrop-blur-sm">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-1/90 px-3 py-2 text-sm text-text-dim">
              <Loader2 size={14} className="animate-spin" />
              Loading PDF…
            </div>
          </div>
        )}
        {error && !loading && (
          <div className="m-6 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm text-warning">
            <div className="font-semibold">Could not open PDF</div>
            <div className="mt-1 text-text-dim">{error}</div>
          </div>
        )}
        {doc && !error && (
          <div className="mx-auto flex flex-col items-center gap-6 px-12 py-8">
            {Array.from({ length: doc.numPages }, (_, i) => i + 1).map((pageNumber) => (
              <div
                key={pageNumber}
                ref={(el) => {
                  pageRefs.current.set(pageNumber, el)
                }}
                data-page={pageNumber}
              >
                <PdfPage
                  doc={doc}
                  pageNumber={pageNumber}
                  scale={scale}
                  data={annotations.pages[pageNumber]}
                  toolSettings={toolSettings}
                  active={pageNumber === currentPage}
                  onActivate={() => setCurrentPage(pageNumber)}
                  onChange={(data) => onPageChange(pageNumber, data)}
                />
              </div>
            ))}
          </div>
        )}
        {pdfDoc && !doc && !error && !loading && (
          <div className="m-6 rounded-lg border border-border bg-surface-1/70 p-4 text-sm text-text-dim">
            Preparing renderer…
          </div>
        )}
      </div>

      <PdfStatusBar
        currentPage={currentPage}
        pageCount={pageCount}
        annotations={annotations}
      />
    </div>
  )
}
