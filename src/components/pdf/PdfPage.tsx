import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getStroke } from 'perfect-freehand'
import { Trash2, Type } from 'lucide-react'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import type {
  OverlayStroke,
  PdfHighlight,
  PdfPageAnnotations,
  PdfTextNote
} from '@shared/types'
import { uid } from '@/lib/utils'
import { cn } from '@/lib/cn'
import { initPdfjs } from '@/lib/pdfjs'

export type PdfTool = 'select' | 'pen' | 'eraser' | 'highlight' | 'underline' | 'strikethrough' | 'note'

export interface PdfToolSettings {
  tool: PdfTool
  penColor: string
  penSize: number
  highlightColor: string
  noteColor: string
  noteFontSize: number
  noteBackground: string
}

interface PdfPageProps {
  doc: PDFDocumentProxy
  pageNumber: number
  scale: number
  data: PdfPageAnnotations | undefined
  toolSettings: PdfToolSettings
  onChange(next: PdfPageAnnotations): void
  active: boolean
  onActivate(): void
}

function strokePath(stroke: OverlayStroke, smoothing = 0.55): string {
  const pts = getStroke(stroke.points, {
    size: stroke.size,
    thinning: 0.45,
    smoothing,
    streamline: 0.4,
    simulatePressure: true
  })
  if (!pts.length) return ''
  return (
    pts.reduce((acc, [x, y], i, arr) => {
      if (i === 0) return `M ${x.toFixed(2)} ${y.toFixed(2)}`
      const [x1, y1] = arr[(i + 1) % arr.length]
      return `${acc} Q ${x.toFixed(2)} ${y.toFixed(2)} ${((x + x1) / 2).toFixed(2)} ${((y + y1) / 2).toFixed(2)}`
    }, '') + ' Z'
  )
}

function eraseStroke(strokes: OverlayStroke[], x: number, y: number, radius: number): OverlayStroke[] {
  return strokes.filter((stroke) => {
    return !stroke.points.some(([px, py]) => {
      const dx = px - x
      const dy = py - y
      return Math.hypot(dx, dy) < radius + stroke.size / 2
    })
  })
}

function PdfPageInner({
  doc,
  pageNumber,
  scale,
  data,
  toolSettings,
  onChange,
  active,
  onActivate
}: PdfPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [page, setPage] = useState<PDFPageProxy | null>(null)
  const [pageDim, setPageDim] = useState<{ w: number; h: number }>({ w: 612, h: 792 })
  const [renderError, setRenderError] = useState<string | null>(null)
  const [drawing, setDrawing] = useState<OverlayStroke | null>(null)
  const [drawingHighlight, setDrawingHighlight] = useState<PdfHighlight | null>(null)
  const highlightAnchorRef = useRef<{ x: number; y: number; baseHeight: number } | null>(null)
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [draggingNote, setDraggingNote] = useState<{ id: string; offX: number; offY: number } | null>(null)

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

  const baseStrokes = data?.strokes ?? []
  const baseHighlights = data?.highlights ?? []
  const baseNotes = data?.notes ?? []

  const ensureData = useCallback((): PdfPageAnnotations => {
    return (
      data ?? {
        page: pageNumber,
        width: pageDim.w,
        height: pageDim.h,
        strokes: [],
        highlights: [],
        notes: []
      }
    )
  }, [data, pageNumber, pageDim])

  const commitChange = useCallback(
    (patch: Partial<PdfPageAnnotations>): void => {
      const cur = ensureData()
      const next: PdfPageAnnotations = {
        ...cur,
        page: pageNumber,
        width: pageDim.w,
        height: pageDim.h,
        ...patch
      }
      onChange(next)
    },
    [ensureData, onChange, pageNumber, pageDim]
  )

  function localPoint(e: React.PointerEvent<SVGSVGElement>): [number, number, number] {
    const target = e.currentTarget as SVGSVGElement
    const rect = target.getBoundingClientRect()
    const sx = pageDim.w / rect.width
    const sy = pageDim.h / rect.height
    const x = (e.clientX - rect.left) * sx
    const y = (e.clientY - rect.top) * sy
    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5
    return [x, y, pressure]
  }

  function startDraw(e: React.PointerEvent<SVGSVGElement>): void {
    if (!active) onActivate()
    if (toolSettings.tool === 'pen') {
      const pt = localPoint(e)
      const stroke: OverlayStroke = {
        color: toolSettings.penColor,
        size: toolSettings.penSize,
        points: [pt]
      }
      setDrawing(stroke)
      ;(e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId)
    } else if (
      toolSettings.tool === 'highlight' ||
      toolSettings.tool === 'underline' ||
      toolSettings.tool === 'strikethrough'
    ) {
      const [x, y] = localPoint(e)
      const baseHeight =
        toolSettings.tool === 'highlight'
          ? Math.max(14, toolSettings.penSize * 4)
          : Math.max(2, toolSettings.penSize * 1.5)
      const highlight: PdfHighlight = {
        id: uid('h'),
        page: pageNumber,
        x,
        y: toolSettings.tool === 'highlight' ? y - baseHeight / 2 : y - baseHeight,
        width: 0,
        height: baseHeight,
        color: toolSettings.highlightColor,
        kind: toolSettings.tool
      }
      highlightAnchorRef.current = { x, y, baseHeight }
      setDrawingHighlight(highlight)
      ;(e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId)
    } else if (toolSettings.tool === 'eraser') {
      const [x, y] = localPoint(e)
      eraseAt(x, y)
      ;(e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId)
    } else if (toolSettings.tool === 'note') {
      const [x, y] = localPoint(e)
      const w = 180
      const h = 70
      const note: PdfTextNote = {
        id: uid('n'),
        page: pageNumber,
        x: Math.max(0, Math.min(pageDim.w - w, x - w / 2)),
        y: Math.max(0, Math.min(pageDim.h - h, y - 12)),
        width: w,
        height: h,
        text: '',
        color: toolSettings.noteColor,
        fontSize: toolSettings.noteFontSize,
        background: toolSettings.noteBackground
      }
      commitChange({ notes: [...baseNotes, note] })
      setEditingNoteId(note.id)
    }
  }

  function moveDraw(e: React.PointerEvent<SVGSVGElement>): void {
    if (toolSettings.tool === 'pen' && drawing) {
      const pt = localPoint(e)
      setDrawing({ ...drawing, points: [...drawing.points, pt] })
    } else if (drawingHighlight && highlightAnchorRef.current) {
      const [x, y] = localPoint(e)
      const anchor = highlightAnchorRef.current
      const minX = Math.min(anchor.x, x)
      const maxX = Math.max(anchor.x, x)
      const dragWidth = maxX - minX
      // Direction-agnostic geometry: highlight stays one line tall by default,
      // but stretches vertically when the user drags across multiple lines.
      let nextX = minX
      let nextY = drawingHighlight.y
      let nextHeight = drawingHighlight.height
      const verticalDelta = Math.abs(y - anchor.y)
      if (drawingHighlight.kind === 'highlight') {
        // For multi-line highlight: anchor sits in the middle of a line; expand box vertically.
        const minY = Math.min(anchor.y, y) - anchor.baseHeight / 2
        const maxY = Math.max(anchor.y, y) + anchor.baseHeight / 2
        nextY = minY
        nextHeight = Math.max(anchor.baseHeight, maxY - minY)
      } else if (verticalDelta > anchor.baseHeight * 4) {
        // For underline/strike: anchor sits at line baseline; only re-anchor for big vertical drags
        nextY = y - anchor.baseHeight
      }
      setDrawingHighlight({
        ...drawingHighlight,
        x: nextX,
        y: nextY,
        width: dragWidth,
        height: nextHeight
      })
    } else if (toolSettings.tool === 'eraser' && (e.buttons & 1) === 1) {
      const [x, y] = localPoint(e)
      eraseAt(x, y)
    }
  }

  function endDraw(): void {
    if (drawing) {
      if (drawing.points.length > 1) {
        commitChange({ strokes: [...baseStrokes, drawing] })
      }
      setDrawing(null)
    }
    if (drawingHighlight) {
      if (drawingHighlight.width > 4) {
        commitChange({ highlights: [...baseHighlights, drawingHighlight] })
      }
      setDrawingHighlight(null)
      highlightAnchorRef.current = null
    }
  }

  function eraseAt(x: number, y: number): void {
    const radius = 16
    const nextStrokes = eraseStroke(baseStrokes, x, y, radius)
    const nextHighlights = baseHighlights.filter((h) => {
      return !(x >= h.x && x <= h.x + h.width && y >= h.y && y <= h.y + h.height)
    })
    const nextNotes = baseNotes.filter((n) => {
      return !(x >= n.x && x <= n.x + n.width && y >= n.y && y <= n.y + n.height)
    })
    if (
      nextStrokes.length !== baseStrokes.length ||
      nextHighlights.length !== baseHighlights.length ||
      nextNotes.length !== baseNotes.length
    ) {
      commitChange({
        strokes: nextStrokes,
        highlights: nextHighlights,
        notes: nextNotes
      })
    }
  }

  function updateNote(id: string, patch: Partial<PdfTextNote>): void {
    commitChange({
      notes: baseNotes.map((n) => (n.id === id ? { ...n, ...patch } : n))
    })
  }

  function deleteNote(id: string): void {
    commitChange({ notes: baseNotes.filter((n) => n.id !== id) })
    setEditingNoteId((cur) => (cur === id ? null : cur))
  }

  function dragNoteStart(e: React.PointerEvent<HTMLDivElement>, note: PdfTextNote): void {
    if (toolSettings.tool !== 'select' && toolSettings.tool !== 'note') return
    // Don't start drag if pointer-down originated from an interactive child
    // (button, textarea, input). This is what allowed the trash button click to
    // get hijacked by setPointerCapture on the parent.
    const downTarget = e.target as HTMLElement | null
    if (downTarget && downTarget.closest('button, textarea, input')) return
    const target = e.currentTarget
    const rect = (target.parentElement as HTMLDivElement)?.getBoundingClientRect()
    if (!rect) return
    const sx = pageDim.w / rect.width
    const sy = pageDim.h / rect.height
    const localX = (e.clientX - rect.left) * sx
    const localY = (e.clientY - rect.top) * sy
    setDraggingNote({ id: note.id, offX: localX - note.x, offY: localY - note.y })
    target.setPointerCapture(e.pointerId)
    e.stopPropagation()
  }

  function dragNoteMove(e: React.PointerEvent<HTMLDivElement>): void {
    if (!draggingNote) return
    const rect = (e.currentTarget.parentElement as HTMLDivElement | null)?.getBoundingClientRect()
    if (!rect) return
    const sx = pageDim.w / rect.width
    const sy = pageDim.h / rect.height
    const localX = (e.clientX - rect.left) * sx
    const localY = (e.clientY - rect.top) * sy
    updateNote(draggingNote.id, {
      x: Math.max(0, localX - draggingNote.offX),
      y: Math.max(0, localY - draggingNote.offY)
    })
  }

  function dragNoteEnd(e: React.PointerEvent<HTMLDivElement>): void {
    if (draggingNote) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // ignore cleanup error
      }
    }
    setDraggingNote(null)
  }

  const interactive = active
  const isPenLike =
    toolSettings.tool === 'pen' ||
    toolSettings.tool === 'highlight' ||
    toolSettings.tool === 'underline' ||
    toolSettings.tool === 'strikethrough'

  const cursorStyle = useMemo(() => {
    if (!interactive || toolSettings.tool === 'select') return 'default'
    if (toolSettings.tool === 'eraser') return 'cell'
    if (toolSettings.tool === 'note') return 'text'
    return 'crosshair'
  }, [interactive, toolSettings.tool])

  const renderedScale = scale
  const displayWidth = pageDim.w * renderedScale
  const displayHeight = pageDim.h * renderedScale

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative mx-auto rounded-md border border-border bg-white shadow-soft transition-shadow',
        active ? 'ring-2 ring-accent/60 shadow-glow' : 'hover:shadow-glow'
      )}
      style={{ width: displayWidth, height: displayHeight }}
      onMouseDown={onActivate}
    >
      <canvas
        ref={canvasRef}
        className="block rounded-md"
        style={{ width: displayWidth, height: displayHeight }}
      />
      {renderError ? (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-danger">
          {renderError}
        </div>
      ) : null}

      <svg
        className="pointer-events-none absolute inset-0"
        viewBox={`0 0 ${pageDim.w} ${pageDim.h}`}
        preserveAspectRatio="none"
        width={displayWidth}
        height={displayHeight}
      >
        {baseHighlights.map((h) => {
          if (h.kind === 'highlight') {
            return (
              <rect
                key={h.id}
                x={h.x}
                y={h.y}
                width={h.width}
                height={h.height}
                fill={h.color}
                fillOpacity={0.32}
              />
            )
          }
          if (h.kind === 'underline') {
            return (
              <line
                key={h.id}
                x1={h.x}
                x2={h.x + h.width}
                y1={h.y + h.height}
                y2={h.y + h.height}
                stroke={h.color}
                strokeWidth={Math.max(1, h.height * 0.18)}
              />
            )
          }
          return (
            <line
              key={h.id}
              x1={h.x}
              x2={h.x + h.width}
              y1={h.y + h.height / 2}
              y2={h.y + h.height / 2}
              stroke={h.color}
              strokeWidth={Math.max(1, h.height * 0.16)}
            />
          )
        })}
        {drawingHighlight && drawingHighlight.kind === 'highlight' ? (
          <rect
            x={drawingHighlight.x}
            y={drawingHighlight.y}
            width={drawingHighlight.width}
            height={drawingHighlight.height}
            fill={drawingHighlight.color}
            fillOpacity={0.25}
            stroke={drawingHighlight.color}
            strokeOpacity={0.55}
            strokeWidth={1}
          />
        ) : null}
        {drawingHighlight && drawingHighlight.kind !== 'highlight' ? (
          <line
            x1={drawingHighlight.x}
            x2={drawingHighlight.x + drawingHighlight.width}
            y1={
              drawingHighlight.kind === 'underline'
                ? drawingHighlight.y + drawingHighlight.height
                : drawingHighlight.y + drawingHighlight.height / 2
            }
            y2={
              drawingHighlight.kind === 'underline'
                ? drawingHighlight.y + drawingHighlight.height
                : drawingHighlight.y + drawingHighlight.height / 2
            }
            stroke={drawingHighlight.color}
            strokeWidth={Math.max(1, drawingHighlight.height * 0.18)}
          />
        ) : null}
        {baseStrokes.map((stroke, i) => (
          <path key={`s-${i}`} d={strokePath(stroke)} fill={stroke.color} />
        ))}
        {drawing ? <path d={strokePath(drawing)} fill={drawing.color} /> : null}
      </svg>

      {interactive && (isPenLike || toolSettings.tool === 'eraser' || toolSettings.tool === 'note') ? (
        <svg
          className="absolute inset-0"
          viewBox={`0 0 ${pageDim.w} ${pageDim.h}`}
          preserveAspectRatio="none"
          width={displayWidth}
          height={displayHeight}
          style={{ cursor: cursorStyle, touchAction: 'none' }}
          onPointerDown={startDraw}
          onPointerMove={moveDraw}
          onPointerUp={endDraw}
          onPointerCancel={endDraw}
        />
      ) : null}

      {/* Notes layer is rendered AFTER the interactive overlay so the sticky-note
          rectangles sit on top and capture clicks (delete, edit, drag). The
          surrounding div uses pointer-events-none so the rest of the page area
          still passes events through to the interactive SVG below. */}
      <div className="pointer-events-none absolute inset-0">
        {baseNotes.map((note) => {
          const left = (note.x / pageDim.w) * 100
          const top = (note.y / pageDim.h) * 100
          const w = (note.width / pageDim.w) * 100
          const h = (note.height / pageDim.h) * 100
          const isEditing = editingNoteId === note.id
          return (
            <div
              key={note.id}
              className={cn(
                'absolute rounded-md border text-[12px] shadow-soft',
                'pointer-events-auto select-text'
              )}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${w}%`,
                height: `${h}%`,
                background: note.background ?? 'rgba(255, 248, 187, 0.96)',
                color: note.color,
                borderColor: 'rgba(0,0,0,0.12)',
                cursor:
                  toolSettings.tool === 'select' || toolSettings.tool === 'note'
                    ? 'move'
                    : 'default'
              }}
              onPointerDown={(e) => dragNoteStart(e, note)}
              onPointerMove={dragNoteMove}
              onPointerUp={dragNoteEnd}
              onDoubleClick={() => setEditingNoteId(note.id)}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-black/10 bg-black/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-black/60">
                  <span className="flex items-center gap-1">
                    <Type size={10} /> Note
                  </span>
                  <button
                    type="button"
                    aria-label="Delete note"
                    title="Delete note"
                    className="rounded p-0.5 text-black/50 hover:bg-black/10 hover:text-danger transition-colors"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNote(note.id)
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                {isEditing ? (
                  <textarea
                    autoFocus
                    className="flex-1 w-full resize-none bg-transparent p-1.5 text-[12px] outline-none"
                    value={note.text}
                    placeholder="Type a note…"
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => updateNote(note.id, { text: e.target.value })}
                    onBlur={() => setEditingNoteId(null)}
                    style={{ color: note.color, fontSize: note.fontSize }}
                  />
                ) : (
                  <div
                    className="flex-1 overflow-hidden whitespace-pre-wrap break-words p-1.5"
                    style={{ color: note.color, fontSize: note.fontSize }}
                  >
                    {note.text || <span className="text-black/40">Double click to edit</span>}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="pointer-events-none absolute -left-10 top-2 text-xs font-mono text-text-dim">
        {pageNumber}
      </div>
    </div>
  )
}

export const PdfPage = memo(PdfPageInner)

export function ensurePdfjs(): void {
  initPdfjs()
}
