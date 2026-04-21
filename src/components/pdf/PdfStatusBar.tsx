import { memo, useMemo } from 'react'
import { Plus } from 'lucide-react'
import type { PdfAnnotations } from '@shared/types'

interface Props {
  currentPage: number
  pageCount: number
  annotations: PdfAnnotations
}

export const PdfStatusBar = memo(function PdfStatusBar({
  currentPage,
  pageCount,
  annotations
}: Props): JSX.Element {
  const summary = useMemo(() => {
    let h = 0
    let n = 0
    let s = 0
    const all = annotations.pages
    for (const k in all) {
      const p = all[k]
      if (!p) continue
      h += p.highlights?.length ?? 0
      n += p.notes?.length ?? 0
      s += p.strokes?.length ?? 0
    }
    return { highlights: h, notes: n, strokes: s, total: h + n + s }
  }, [annotations])

  return (
    <div className="flex flex-shrink-0 items-center justify-between border-t border-border bg-surface-1/70 px-3 py-1.5 text-[11px] text-text-dim">
      <span className="flex items-center gap-3">
        <span>
          PDF · Page {currentPage} of {pageCount || '—'}
        </span>
        {summary.total > 0 && (
          <span className="rounded bg-surface-3/60 px-1.5 py-0.5 text-[10px]">
            {summary.total} annotation{summary.total === 1 ? '' : 's'}
            <span className="ml-1 text-text-mute">
              · {summary.highlights} hl · {summary.notes} note{summary.notes === 1 ? '' : 's'} ·{' '}
              {summary.strokes} stroke{summary.strokes === 1 ? '' : 's'}
            </span>
          </span>
        )}
      </span>
      <span className="flex items-center gap-2">
        <Plus size={11} /> Ctrl+= / Ctrl+- zoom · Ctrl+0 fit · Ctrl+S save · S/P/H/U/T/E tools
      </span>
    </div>
  )
})
