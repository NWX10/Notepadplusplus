import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getStroke } from 'perfect-freehand'
import { Eraser, Pen, RotateCcw, Trash2 } from 'lucide-react'
import { ColorSwatch } from '@/components/ui/ColorSwatch'
import { COLOR_SWATCHES } from '@/lib/fonts'
import { cn } from '@/lib/cn'
import type { SketchStroke } from './extensions/InlineSketch'

const PEN_SIZES = [2, 3, 5, 8, 12]

function strokeToPath(stroke: SketchStroke): string {
  const pts = getStroke(stroke.points, {
    size: stroke.size,
    thinning: 0.55,
    smoothing: 0.65,
    streamline: 0.45
  })
  if (!pts.length) return ''
  const d = pts.reduce((acc, [x, y], i, arr) => {
    if (i === 0) return `M ${x.toFixed(2)} ${y.toFixed(2)}`
    const [x1, y1] = arr[(i + 1) % arr.length]
    return `${acc} Q ${x.toFixed(2)} ${y.toFixed(2)} ${((x + x1) / 2).toFixed(2)} ${((y + y1) / 2).toFixed(2)}`
  }, '')
  return `${d} Z`
}

function distance(a: [number, number], b: [number, number]): number {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  return Math.sqrt(dx * dx + dy * dy)
}

interface InlineSketchToolbarProps {
  tool: 'pen' | 'eraser'
  setTool: (tool: 'pen' | 'eraser') => void
  color: string
  setColor: (color: string) => void
  size: number
  setSize: (size: number) => void
  undo: () => void
  historyLength: number
  pushHistory: () => void
  persist: (next: SketchStroke[]) => void
  deleteNode: () => void
}

function InlineSketchToolbar({
  tool,
  setTool,
  color,
  setColor,
  size,
  setSize,
  undo,
  historyLength,
  pushHistory,
  persist,
  deleteNode
}: InlineSketchToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-2 px-2 py-1.5 border-b border-border bg-surface/60">
      <div className="flex items-center gap-1">
        <button
          onClick={() => setTool('pen')}
          className={cn(
            'h-7 w-7 rounded flex items-center justify-center transition-colors',
            tool === 'pen' ? 'bg-accent/20 text-accent' : 'text-text-dim hover:text-text hover:bg-surface-3'
          )}
          title="Pen"
          aria-label="Pen"
        >
          <Pen size={13} />
        </button>
        <button
          onClick={() => setTool('eraser')}
          className={cn(
            'h-7 w-7 rounded flex items-center justify-center transition-colors',
            tool === 'eraser' ? 'bg-accent/20 text-accent' : 'text-text-dim hover:text-text hover:bg-surface-3'
          )}
          title="Eraser"
          aria-label="Eraser"
        >
          <Eraser size={13} />
        </button>
        <div className="mx-1 h-5 w-px bg-border" />
        <ColorSwatch
          value={color}
          swatches={COLOR_SWATCHES}
          onChange={setColor}
          trigger={
            <button
              className="h-6 w-6 rounded-full border border-border-strong"
              style={{ background: color }}
              title="Pen color"
              aria-label={`Pen color: ${color}`}
            />
          }
        />
        <div className="flex items-center gap-1 ml-2">
          {PEN_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              className={cn(
                'h-6 w-6 rounded flex items-center justify-center transition-colors',
                size === s ? 'bg-surface-3 text-accent' : 'text-text-dim hover:bg-surface-3'
              )}
              title={`${s}px`}
              aria-label={`Pen size ${s}px`}
            >
              <span
                className="rounded-full bg-current"
                style={{ width: Math.max(2, s / 1.5), height: Math.max(2, s / 1.5) }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={undo}
          className="h-7 w-7 rounded text-text-dim hover:text-text hover:bg-surface-3 flex items-center justify-center"
          title="Undo"
          aria-label="Undo"
          disabled={historyLength === 0}
        >
          <RotateCcw size={13} />
        </button>
        <button
          onClick={() => {
            pushHistory()
            persist([])
          }}
          className="h-7 w-7 rounded text-text-dim hover:text-danger hover:bg-danger/10 flex items-center justify-center"
          title="Clear sketch"
          aria-label="Clear sketch"
        >
          <Trash2 size={13} />
        </button>
        <button
          onClick={() => deleteNode()}
          className="h-7 px-2 rounded text-[11px] text-text-dim hover:text-danger hover:bg-danger/10"
          title="Remove sketch block"
          aria-label="Remove sketch block"
        >
          Remove
        </button>
      </div>
    </div>
  )
}

export function InlineSketchView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode, selected } = props
  const initialStrokes = (node.attrs.strokes ?? []) as SketchStroke[]
  const width = (node.attrs.width as number) ?? 720
  const height = (node.attrs.height as number) ?? 240
  const bg = (node.attrs.bg as string) ?? '#1c1c26'

  const [strokes, setStrokes] = useState<SketchStroke[]>(initialStrokes)
  const [history, setHistory] = useState<SketchStroke[][]>([])
  const [drawing, setDrawing] = useState<SketchStroke | null>(null)
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen')
  const [color, setColor] = useState<string>('#a78bfa')
  const [size, setSize] = useState<number>(3)
  const svgRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    setStrokes((node.attrs.strokes ?? []) as SketchStroke[])
  }, [node.attrs.strokes])

  function persist(next: SketchStroke[]) {
    setStrokes(next)
    updateAttributes({ strokes: next })
  }

  function pushHistory() {
    setHistory((h) => [...h.slice(-30), strokes])
  }

  function undo() {
    setHistory((h) => {
      if (!h.length) return h
      const prev = h[h.length - 1]
      persist(prev)
      return h.slice(0, -1)
    })
  }

  function clientPoint(e: React.PointerEvent<SVGSVGElement>): [number, number, number] {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return [0, 0, 0.5]
    return [e.clientX - rect.left, e.clientY - rect.top, e.pressure || 0.5]
  }

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pushHistory()
    if (tool === 'pen') {
      setDrawing({ points: [clientPoint(e)], color, size })
    } else {
      eraseAt(clientPoint(e))
    }
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (tool === 'pen' && drawing) {
      setDrawing((d) => (d ? { ...d, points: [...d.points, clientPoint(e)] } : d))
    } else if (tool === 'eraser' && (e.buttons & 1) === 1) {
      eraseAt(clientPoint(e))
    }
  }

  function onPointerUp() {
    if (drawing && drawing.points.length > 1) {
      persist([...strokes, drawing])
    }
    setDrawing(null)
  }

  function eraseAt(point: [number, number, number]) {
    const xy: [number, number] = [point[0], point[1]]
    const next = strokes.filter((s) => !s.points.some((p) => distance([p[0], p[1]], xy) < 14))
    if (next.length !== strokes.length) persist(next)
  }

  const paths = useMemo(() => strokes.map((s) => ({ d: strokeToPath(s), color: s.color })), [strokes])
  const previewPath = drawing ? strokeToPath(drawing) : null

  return (
    <NodeViewWrapper
      data-inline-sketch
      className={cn(
        'inline-sketch group/sketch',
        selected && 'ring-2 ring-accent ring-offset-2 ring-offset-bg'
      )}
      style={{ width: '100%', maxWidth: width }}
      contentEditable={false}
    >
      <InlineSketchToolbar
        tool={tool}
        setTool={setTool}
        color={color}
        setColor={setColor}
        size={size}
        setSize={setSize}
        undo={undo}
        historyLength={history.length}
        pushHistory={pushHistory}
        persist={persist}
        deleteNode={deleteNode}
      />
      <svg
        ref={svgRef}
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ background: bg, touchAction: 'none', cursor: tool === 'pen' ? 'crosshair' : 'cell', display: 'block' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {paths.map((p, i) => (
          <path key={i} d={p.d} fill={p.color} />
        ))}
        {previewPath && drawing && <path d={previewPath} fill={drawing.color} opacity={0.85} />}
      </svg>
    </NodeViewWrapper>
  )
}
