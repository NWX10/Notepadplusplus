import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  PdfAnnotations,
  PdfDoc,
  PdfPageAnnotations,
  ScriptId
} from '@shared/types'
import { ipc } from '@/lib/ipc'
import { initPdfjs } from '@/lib/pdfjs'
import { debounce } from '@/lib/debounce'
import { base64ToBytes } from '@/lib/binary'
import { log } from '@/lib/logger'
import { toast } from '@/store/toasts'
import { confirm } from '@/store/confirm'
import { useLibraryStore } from '@/store/library'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfTool, PdfToolSettings } from './PdfPage'

const ZOOM_PRESETS = [0.5, 0.75, 0.9, 1, 1.25, 1.5, 2]

interface UsePdfViewerProps {
  scriptId: ScriptId
  title: string
}

export function usePdfViewer({ scriptId, title }: UsePdfViewerProps) {
  const patchScriptMeta = useLibraryStore((s) => s.patchScriptMeta)

  const [pdfDoc, setPdfDoc] = useState<PdfDoc | null>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [annotations, setAnnotations] = useState<PdfAnnotations>({ pages: {} })
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [pageCount, setPageCount] = useState<number>(0)
  const [scale, setScale] = useState<number>(1)
  const [busy, setBusy] = useState<boolean>(false)

  const [toolSettings, setToolSettings] = useState<PdfToolSettings>({
    tool: 'select',
    penColor: '#a78bfa',
    penSize: 3,
    highlightColor: '#ffeb3b',
    noteColor: '#1f1f1f',
    noteFontSize: 14,
    noteBackground: 'rgba(255, 248, 187, 0.96)'
  })

  const containerRef = useRef<HTMLDivElement | null>(null)
  const pageRefs = useRef<Map<number, HTMLDivElement | null>>(new Map())

  useEffect(() => {
    initPdfjs()
  }, [])

  const loadPdf = useCallback(
    async (preservePage?: number) => {
      try {
        setLoading(true)
        setError(null)
        const data = await ipc.pdf.read({ id: scriptId })
        setPdfDoc(data)
        setAnnotations(data.annotations ?? { pages: {} })
        setPageCount(data.pageCount)
        if (preservePage !== undefined) {
          setCurrentPage(Math.max(1, Math.min(data.pageCount, preservePage)))
        } else {
          setCurrentPage((p) => Math.max(1, Math.min(data.pageCount, p)))
        }
        if (!data.bytesBase64) {
          setError('PDF file is missing on disk.')
          setDoc(null)
          return
        }
        const pdfjs = initPdfjs()
        const bytes = base64ToBytes(data.bytesBase64)
        const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false })
        const next = await task.promise
        setDoc(next)
        setPageCount(next.numPages)
      } catch (err) {
        log.error('pdf', 'load error', err)
        setError((err as Error).message ?? 'Could not open PDF')
        setDoc(null)
      } finally {
        setLoading(false)
      }
    },
    [scriptId]
  )

  useEffect(() => {
    void loadPdf()
    return () => {
      setDoc(null)
      setPdfDoc(null)
    }
  }, [loadPdf])

  const persistAnnotations = useMemo(
    () =>
      debounce(async (id: ScriptId, payload: PdfAnnotations) => {
        try {
          await ipc.pdf.writeAnnotations({ id, annotations: payload })
        } catch (err) {
          log.error('pdf', 'annotations save error', err)
          toast.error('Could not save annotations', (err as Error).message)
        }
      }, 700),
    []
  )

  const updatePageAnnotations = useCallback(
    (page: number, data: PdfPageAnnotations) => {
      setAnnotations((cur) => {
        const next: PdfAnnotations = {
          pages: { ...cur.pages, [page]: data }
        }
        persistAnnotations(scriptId, next)
        return next
      })
    },
    [persistAnnotations, scriptId]
  )

  const goToPage = useCallback((page: number) => {
    const target = pageRefs.current.get(page)
    if (target && containerRef.current) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setCurrentPage(page)
  }, [])

  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    const observer = new IntersectionObserver(
      (entries) => {
        let bestRatio = 0
        let bestPage = currentPage
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.page
          if (id && entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio
            bestPage = Number(id)
          }
        }
        if (bestRatio > 0 && bestPage !== currentPage) {
          setCurrentPage(bestPage)
        }
      },
      { root, threshold: [0.2, 0.5, 0.8] }
    )
    pageRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [pageCount, currentPage, doc])

  const setTool = useCallback((tool: PdfTool) => {
    setToolSettings((s) => ({ ...s, tool }))
  }, [])

  const fitToWidth = useCallback(() => {
    const root = containerRef.current
    if (!root || !doc) return
    void doc.getPage(currentPage).then((page) => {
      const viewport = page.getViewport({ scale: 1 })
      const targetWidth = root.clientWidth - 96
      if (targetWidth > 0) {
        setScale(Math.max(0.3, Math.min(3, targetWidth / viewport.width)))
      }
    })
  }, [doc, currentPage])

  const zoomIn = useCallback(() => {
    setScale((cur) => {
      const next = ZOOM_PRESETS.find((z) => z > cur + 0.01)
      return next ?? Math.min(3, cur + 0.25)
    })
  }, [])

  const zoomOut = useCallback(() => {
    setScale((cur) => {
      const lower = [...ZOOM_PRESETS].reverse().find((z) => z < cur - 0.01)
      return lower ?? Math.max(0.3, cur - 0.25)
    })
  }, [])

  const addPage = useCallback(async () => {
    setBusy(true)
    try {
      const result = await ipc.pdf.addPage({ id: scriptId, afterPage: currentPage })
      patchScriptMeta({
        id: scriptId,
        title,
        folderId: null,
        createdAt: 0,
        updatedAt: Date.now(),
        language: 'auto',
        wordCount: 0,
        kind: 'pdf',
        pdfPageCount: result.pageCount
      })
      await loadPdf(currentPage + 1)
      toast.success('Page added', `Now ${result.pageCount} pages`)
    } catch (err) {
      toast.error('Add page failed', (err as Error).message)
    } finally {
      setBusy(false)
    }
  }, [scriptId, title, currentPage, loadPdf, patchScriptMeta])

  const deletePage = useCallback(async () => {
    if (pageCount <= 1) {
      toast.warn('Cannot delete the only page')
      return
    }
    const ok = await confirm({
      title: 'Delete page?',
      description: `This will permanently remove page ${currentPage} from the PDF.`,
      confirmLabel: 'Delete',
      tone: 'danger'
    })
    if (!ok) return
    setBusy(true)
    try {
      const target = currentPage
      const result = await ipc.pdf.deletePage({ id: scriptId, page: target })
      patchScriptMeta({
        id: scriptId,
        title,
        folderId: null,
        createdAt: 0,
        updatedAt: Date.now(),
        language: 'auto',
        wordCount: 0,
        kind: 'pdf',
        pdfPageCount: result.pageCount
      })
      await loadPdf(Math.max(1, target - 1))
      toast.success('Page deleted')
    } catch (err) {
      toast.error('Delete page failed', (err as Error).message)
    } finally {
      setBusy(false)
    }
  }, [scriptId, title, currentPage, pageCount, loadPdf, patchScriptMeta])

  const exportFlattened = useCallback(async () => {
    setBusy(true)
    try {
      const flushed = persistAnnotations.flush?.()
      if (flushed && typeof (flushed as PromiseLike<void>).then === 'function') {
        await flushed
      }
      const result = await ipc.pdf.exportFlattened({ id: scriptId, defaultName: title })
      if (result) toast.success('Exported PDF', result.savedTo)
    } catch (err) {
      toast.error('Export failed', (err as Error).message)
    } finally {
      setBusy(false)
    }
  }, [persistAnnotations, scriptId, title])

  const saveNow = useCallback(async () => {
    try {
      const flushed = persistAnnotations.flush?.()
      if (flushed && typeof (flushed as PromiseLike<void>).then === 'function') {
        await flushed
      } else if (!flushed) {
        await ipc.pdf.writeAnnotations({ id: scriptId, annotations })
      }
      toast.success('Annotations saved')
    } catch (err) {
      toast.error('Save failed', (err as Error).message)
    }
  }, [annotations, persistAnnotations, scriptId])

  const onPageChange = useCallback(
    (page: number, data: PdfPageAnnotations) => {
      updatePageAnnotations(page, data)
    },
    [updatePageAnnotations]
  )

  return {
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
  }
}
