import { type RefObject, useEffect } from 'react'
import type { PdfTool } from './PdfPage'

interface Deps {
  containerRef: RefObject<HTMLDivElement>
  zoomIn(): void
  zoomOut(): void
  fitToWidth(): void
  goToPage(page: number): void
  saveNow(): void | Promise<void>
  setTool(tool: PdfTool): void
  currentPage: number
  pageCount: number
}

/**
 * Wires keyboard shortcuts for the PDF viewer. We don't capture keys when the
 * user is typing in inputs / textareas / contenteditable, and we only respond
 * when focus is inside the viewer (so it doesn't fight script editor shortcuts).
 */
export function usePdfKeyboard({
  containerRef,
  zoomIn,
  zoomOut,
  fitToWidth,
  goToPage,
  saveNow,
  setTool,
  currentPage,
  pageCount
}: Deps): void {
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      const inFocus =
        containerRef.current?.contains(document.activeElement) ||
        target?.closest?.('.pdf-viewer-root')
      if (!inFocus) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key === '=') {
        e.preventDefault()
        zoomIn()
        return
      }
      if (mod && e.key === '-') {
        e.preventDefault()
        zoomOut()
        return
      }
      if (mod && e.key === '0') {
        e.preventDefault()
        fitToWidth()
        return
      }
      if (e.key === 'PageDown') {
        e.preventDefault()
        goToPage(Math.min(pageCount, currentPage + 1))
        return
      }
      if (e.key === 'PageUp') {
        e.preventDefault()
        goToPage(Math.max(1, currentPage - 1))
        return
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void saveNow()
        return
      }
      if (mod) return
      const k = e.key.toLowerCase()
      if (k === 's') return setTool('select')
      if (k === 'p') return setTool('pen')
      if (k === 'h') return setTool('highlight')
      if (k === 'u') return setTool('underline')
      if (k === 'e') return setTool('eraser')
      if (k === 't') return setTool('note')
      if (e.key === 'Escape') setTool('select')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    containerRef,
    zoomIn,
    zoomOut,
    fitToWidth,
    goToPage,
    saveNow,
    setTool,
    currentPage,
    pageCount
  ])
}
