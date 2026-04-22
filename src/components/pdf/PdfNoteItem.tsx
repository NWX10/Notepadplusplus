import { Trash2, Type } from 'lucide-react'
import type { PdfTextNote } from '@shared/types'
import { cn } from '@/lib/cn'
import type { PdfTool } from './PdfPage'

interface PdfNoteItemProps {
  note: PdfTextNote
  pageDim: { w: number; h: number }
  tool: PdfTool
  isEditing: boolean
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void
  onDragMove: (e: React.PointerEvent<HTMLDivElement>) => void
  onDragEnd: (e: React.PointerEvent<HTMLDivElement>) => void
  onDoubleClick: () => void
  onDelete: () => void
  onUpdate: (text: string) => void
  onBlur: () => void
}

export function PdfNoteItem({
  note,
  pageDim,
  tool,
  isEditing,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDoubleClick,
  onDelete,
  onUpdate,
  onBlur
}: PdfNoteItemProps) {
  const left = (note.x / pageDim.w) * 100
  const top = (note.y / pageDim.h) * 100
  const w = (note.width / pageDim.w) * 100
  const h = (note.height / pageDim.h) * 100

  return (
    <div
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
        cursor: tool === 'select' || tool === 'note' ? 'move' : 'default'
      }}
      onPointerDown={onDragStart}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
      onDoubleClick={onDoubleClick}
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
              onDelete()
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
            onChange={(e) => onUpdate(e.target.value)}
            onBlur={onBlur}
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
}
