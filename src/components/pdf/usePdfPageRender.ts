import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'

export function usePdfPageRender(doc: PDFDocumentProxy, pageNumber: number, scale: number) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [page, setPage] = useState<PDFPageProxy | null>(null)
  const [pageDim, setPageDim] = useState<{ w: number; h: number }>({ w: 612, h: 792 })
  const [renderError, setRenderError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void doc.getPage(pageNumber).then((p) => {
      if (cancelled) return
      setPage(p)
      const viewport = p.getViewport({ scale: 1 })
      setPageDim({ w: viewport.width, h: viewport.height })
    })
    return () => {
      cancelled = true
    }
  }, [doc, pageNumber])

  useEffect(() => {
    if (!page || !canvasRef.current) return
    const canvas = canvasRef.current
    const dpr = Math.max(1, window.devicePixelRatio || 1)
    const viewport = page.getViewport({ scale: scale * dpr })

    canvas.width = viewport.width
    canvas.height = viewport.height
    canvas.style.width = `${viewport.width / dpr}px`
    canvas.style.height = `${viewport.height / dpr}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    setRenderError(null)

    const task = page.render({
      canvas,
      canvasContext: ctx,
      viewport
    })

    task.promise.catch((err) => {
      if (err?.name === 'RenderingCancelledException') return
      setRenderError(err?.message ?? 'Render failed')
    })

    return () => {
      try {
        task.cancel()
      } catch {
        // ignore cancellation race
      }
    }
  }, [page, scale])

  return { canvasRef, pageDim, renderError }
}
