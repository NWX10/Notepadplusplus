import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  FilePlus2,
  FileX,
  Highlighter,
  MousePointer,
  Pen,
  Save,
  Strikethrough,
  Type,
  Underline,
  ZoomIn,
  ZoomOut
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'
import { cn } from '@/lib/cn'
import { COLOR_SWATCHES } from '@/lib/fonts'
import type { PdfTool, PdfToolSettings } from './PdfPage'

export const HIGHLIGHT_COLORS = ['#ffeb3b', '#ffb74d', '#aed581', '#4fc3f7', '#ba68c8']
export const NOTE_COLORS = ['#1f1f1f', '#0d47a1', '#b71c1c', '#1b5e20', '#5d4037']
export const NOTE_BG = [
  'rgba(255, 248, 187, 0.96)',
  'rgba(178, 235, 242, 0.95)',
  'rgba(255, 205, 210, 0.95)',
  'rgba(220, 237, 200, 0.95)',
  'rgba(225, 190, 231, 0.95)'
]

interface PdfToolbarProps {
  toolSettings: PdfToolSettings
  setToolSettings: React.Dispatch<React.SetStateAction<PdfToolSettings>>
  setTool(tool: PdfTool): void
  currentPage: number
  pageCount: number
  scale: number
  busy: boolean
  onGoToPage(page: number): void
  onSetCurrentPage(page: number): void
  onZoomIn(): void
  onZoomOut(): void
  onFitToWidth(): void
  onAddPage(): void
  onDeletePage(): void
  onSaveNow(): void
  onExportFlattened(): void
}

export const PdfToolbar = memo(function PdfToolbar({
  toolSettings,
  setToolSettings,
  setTool,
  currentPage,
  pageCount,
  scale,
  busy,
  onGoToPage,
  onSetCurrentPage,
  onZoomIn,
  onZoomOut,
  onFitToWidth,
  onAddPage,
  onDeletePage,
  onSaveNow,
  onExportFlattened
}: PdfToolbarProps): JSX.Element {
  return (
    <div className="flex flex-shrink-0 items-center gap-2 border-b border-border bg-surface-1/70 px-3 py-2">
      <PdfToolSelector toolSettings={toolSettings} setTool={setTool} />
      <PdfToolSettingsPanel toolSettings={toolSettings} setToolSettings={setToolSettings} />

      <div className="ml-auto flex items-center gap-2">
        <PdfPageNavigation
          currentPage={currentPage}
          pageCount={pageCount}
          onGoToPage={onGoToPage}
          onSetCurrentPage={onSetCurrentPage}
        />
        <PdfZoomControls
          scale={scale}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onFitToWidth={onFitToWidth}
        />
        <PdfActionControls
          busy={busy}
          onAddPage={onAddPage}
          onDeletePage={onDeletePage}
          onSaveNow={onSaveNow}
          onExportFlattened={onExportFlattened}
        />
      </div>
    </div>
  )
})

interface PdfToolSelectorProps {
  toolSettings: PdfToolSettings
  setTool: (tool: PdfTool) => void
}

function PdfToolSelector({ toolSettings, setTool }: PdfToolSelectorProps): JSX.Element {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-2/70 p-1">
      <ToolButton
        tooltip="Select / drag notes"
        shortcut="S"
        active={toolSettings.tool === 'select'}
        onClick={() => setTool('select')}
      >
        <MousePointer size={14} />
      </ToolButton>
      <ToolButton
        tooltip="Pen"
        shortcut="P"
        active={toolSettings.tool === 'pen'}
        onClick={() => setTool('pen')}
      >
        <Pen size={14} />
      </ToolButton>
      <ToolButton
        tooltip="Highlighter (drag any direction)"
        shortcut="H"
        active={toolSettings.tool === 'highlight'}
        onClick={() => setTool('highlight')}
      >
        <Highlighter size={14} />
      </ToolButton>
      <ToolButton
        tooltip="Underline (drag any direction)"
        shortcut="U"
        active={toolSettings.tool === 'underline'}
        onClick={() => setTool('underline')}
      >
        <Underline size={14} />
      </ToolButton>
      <ToolButton
        tooltip="Strikethrough (drag any direction)"
        active={toolSettings.tool === 'strikethrough'}
        onClick={() => setTool('strikethrough')}
      >
        <Strikethrough size={14} />
      </ToolButton>
      <ToolButton
        tooltip="Text note"
        shortcut="T"
        active={toolSettings.tool === 'note'}
        onClick={() => setTool('note')}
      >
        <Type size={14} />
      </ToolButton>
      <ToolButton
        tooltip="Eraser"
        shortcut="E"
        active={toolSettings.tool === 'eraser'}
        onClick={() => setTool('eraser')}
      >
        <Eraser size={14} />
      </ToolButton>
    </div>
  )
}

interface PdfToolSettingsPanelProps {
  toolSettings: PdfToolSettings
  setToolSettings: React.Dispatch<React.SetStateAction<PdfToolSettings>>
}

function PdfToolSettingsPanel({ toolSettings, setToolSettings }: PdfToolSettingsPanelProps): JSX.Element {
  return (
    <AnimatePresence mode="popLayout">
      {(toolSettings.tool === 'pen' ||
        toolSettings.tool === 'highlight' ||
        toolSettings.tool === 'underline' ||
        toolSettings.tool === 'strikethrough' ||
        toolSettings.tool === 'note') && (
        <motion.div
          key={toolSettings.tool}
          initial={{ opacity: 0, x: 6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 6 }}
          transition={{ duration: 0.15 }}
          className="flex items-center gap-2 rounded-lg border border-border bg-surface-2/70 px-2 py-1"
        >
          {toolSettings.tool === 'pen' && (
            <>
              <span className="text-[11px] text-text-dim">Color</span>
              <div className="flex items-center gap-1">
                {COLOR_SWATCHES.slice(0, 6).map((c) => (
                  <ColorPill
                    key={c}
                    color={c}
                    active={toolSettings.penColor === c}
                    onClick={() => setToolSettings((s) => ({ ...s, penColor: c }))}
                  />
                ))}
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={toolSettings.penSize}
                onChange={(e) =>
                  setToolSettings((s) => ({ ...s, penSize: Number(e.target.value) }))
                }
                className="h-1 w-20 accent-accent"
                aria-label="Pen size"
              />
              <span className="text-[11px] tabular-nums text-text-dim">
                {toolSettings.penSize}px
              </span>
            </>
          )}
          {(toolSettings.tool === 'highlight' ||
            toolSettings.tool === 'underline' ||
            toolSettings.tool === 'strikethrough') && (
            <>
              <span className="text-[11px] text-text-dim">Color</span>
              <div className="flex items-center gap-1">
                {HIGHLIGHT_COLORS.map((c) => (
                  <ColorPill
                    key={c}
                    color={c}
                    active={toolSettings.highlightColor === c}
                    onClick={() => setToolSettings((s) => ({ ...s, highlightColor: c }))}
                  />
                ))}
              </div>
            </>
          )}
          {toolSettings.tool === 'note' && (
            <>
              <span className="text-[11px] text-text-dim">Text</span>
              <div className="flex items-center gap-1">
                {NOTE_COLORS.map((c) => (
                  <ColorPill
                    key={c}
                    color={c}
                    active={toolSettings.noteColor === c}
                    onClick={() => setToolSettings((s) => ({ ...s, noteColor: c }))}
                  />
                ))}
              </div>
              <span className="text-[11px] text-text-dim">Bg</span>
              <div className="flex items-center gap-1">
                {NOTE_BG.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    className={cn(
                      'h-4 w-4 rounded border',
                      toolSettings.noteBackground === c
                        ? 'border-accent ring-1 ring-accent/50'
                        : 'border-border'
                    )}
                    style={{ background: c }}
                    onClick={() => setToolSettings((s) => ({ ...s, noteBackground: c }))}
                  />
                ))}
              </div>
              <input
                type="range"
                min={10}
                max={28}
                step={1}
                value={toolSettings.noteFontSize}
                onChange={(e) =>
                  setToolSettings((s) => ({ ...s, noteFontSize: Number(e.target.value) }))
                }
                className="h-1 w-20 accent-accent"
                aria-label="Note size"
              />
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface PdfPageNavigationProps {
  currentPage: number
  pageCount: number
  onGoToPage: (page: number) => void
  onSetCurrentPage: (page: number) => void
}

function PdfPageNavigation({ currentPage, pageCount, onGoToPage, onSetCurrentPage }: PdfPageNavigationProps): JSX.Element {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-2/70 px-1 py-0.5">
      <Tooltip label="Previous page" shortcut="PgUp">
        <IconButton size="xs" onClick={() => onGoToPage(Math.max(1, currentPage - 1))}>
          <ChevronLeft size={13} />
        </IconButton>
      </Tooltip>
      <input
        className="h-7 w-12 rounded border border-border bg-bg px-1 text-center text-xs"
        value={currentPage}
        onChange={(e) => {
          const v = Number(e.target.value)
          if (Number.isFinite(v)) {
            onSetCurrentPage(Math.max(1, Math.min(pageCount || 1, Math.floor(v))))
          }
        }}
        onBlur={() => onGoToPage(currentPage)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onGoToPage(currentPage)
        }}
      />
      <span className="px-1 text-xs text-text-dim">of {pageCount || '—'}</span>
      <Tooltip label="Next page" shortcut="PgDn">
        <IconButton size="xs" onClick={() => onGoToPage(Math.min(pageCount, currentPage + 1))}>
          <ChevronRight size={13} />
        </IconButton>
      </Tooltip>
    </div>
  )
}

interface PdfZoomControlsProps {
  scale: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFitToWidth: () => void
}

function PdfZoomControls({ scale, onZoomIn, onZoomOut, onFitToWidth }: PdfZoomControlsProps): JSX.Element {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-2/70 px-1 py-0.5">
      <Tooltip label="Zoom out" shortcut="Ctrl+-">
        <IconButton size="xs" onClick={onZoomOut}>
          <ZoomOut size={13} />
        </IconButton>
      </Tooltip>
      <button
        className="rounded px-1.5 text-[11px] tabular-nums text-text-dim hover:text-text"
        onClick={onFitToWidth}
        title="Fit to width (Ctrl+0)"
      >
        {Math.round(scale * 100)}%
      </button>
      <Tooltip label="Zoom in" shortcut="Ctrl+=">
        <IconButton size="xs" onClick={onZoomIn}>
          <ZoomIn size={13} />
        </IconButton>
      </Tooltip>
    </div>
  )
}

interface PdfActionControlsProps {
  busy: boolean
  onAddPage: () => void
  onDeletePage: () => void
  onSaveNow: () => void
  onExportFlattened: () => void
}

function PdfActionControls({ busy, onAddPage, onDeletePage, onSaveNow, onExportFlattened }: PdfActionControlsProps): JSX.Element {
  return (
    <div className="flex items-center gap-1">
      <Tooltip label="Add blank page after current">
        <IconButton size="xs" tone="accent" onClick={onAddPage} disabled={busy}>
          <FilePlus2 size={13} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Delete current page">
        <IconButton size="xs" tone="danger" onClick={onDeletePage} disabled={busy}>
          <FileX size={13} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Save annotations">
        <IconButton size="xs" onClick={onSaveNow}>
          <Save size={13} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Export with annotations as PDF">
        <IconButton size="xs" onClick={onExportFlattened}>
          <Download size={13} />
        </IconButton>
      </Tooltip>
    </div>
  )
}

interface ToolButtonProps {
  tooltip: string
  shortcut?: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}

function ToolButton({ tooltip, shortcut, active, onClick, children }: ToolButtonProps): JSX.Element {
  return (
    <Tooltip label={tooltip} shortcut={shortcut}>
      <IconButton size="xs" tone="accent" active={active} onClick={onClick}>
        {children}
      </IconButton>
    </Tooltip>
  )
}

interface ColorPillProps {
  color: string
  active: boolean
  onClick: () => void
}

function ColorPill({ color, active, onClick }: ColorPillProps): JSX.Element {
  return (
    <button
      type="button"
      className={cn(
        'h-4 w-4 rounded-full border transition-transform',
        active ? 'border-accent ring-1 ring-accent/60 scale-110' : 'border-border'
      )}
      style={{ background: color }}
      onClick={onClick}
      aria-label={`Color ${color}`}
    />
  )
}
