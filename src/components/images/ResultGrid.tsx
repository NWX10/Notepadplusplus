import { memo } from 'react'
import { motion } from 'framer-motion'
import { Download, ExternalLink, Loader2 } from 'lucide-react'
import { capitalize } from '@/lib/utils'
import type { ImageSearchResult } from '@shared/types'

interface ResultGridProps {
  results: ImageSearchResult[]
  insertingId: string | null
  onInsert(result: ImageSearchResult): void
  onOpenExternal(url: string | undefined): void
  showSourceBadge?: boolean
}

interface ResultTileProps {
  r: ImageSearchResult
  idx: number
  isInserting: boolean
  anyInserting: boolean
  showSourceBadge: boolean
  onInsert(result: ImageSearchResult): void
  onOpenExternal(url: string | undefined): void
}

const ResultTile = memo(function ResultTile({
  r,
  idx,
  isInserting,
  anyInserting,
  showSourceBadge,
  onInsert,
  onOpenExternal
}: ResultTileProps): JSX.Element {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(idx * 0.012, 0.25) }}
      className="group relative mb-2 break-inside-avoid overflow-hidden rounded-lg border border-border/40 bg-surface-2/40 hover:border-accent/40 hover:shadow-soft transition-all"
    >
      <button
        onClick={() => onInsert(r)}
        disabled={anyInserting}
        className="block w-full text-left disabled:cursor-wait"
        title="Click to insert into script"
      >
        <img
          src={r.thumbUrl || r.url}
          alt={r.alt ?? ''}
          loading="lazy"
          draggable={false}
          referrerPolicy="no-referrer"
          className="block w-full h-auto"
          onError={(e) => {
            const el = e.currentTarget
            el.style.opacity = '0.2'
            el.classList.add('bg-surface-3')
          }}
        />
      </button>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0 opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onInsert(r)
          }}
          disabled={anyInserting}
          className="pointer-events-auto flex h-7 items-center gap-1 rounded-md bg-accent/90 px-2 text-[11px] font-medium text-bg shadow-soft hover:bg-accent disabled:opacity-50"
          title="Insert image"
        >
          {isInserting ? (
            <Loader2 size={11} className="animate-spin" />
          ) : (
            <Download size={11} />
          )}
          {isInserting ? 'Saving…' : 'Insert'}
        </button>
        {r.sourceUrl && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onOpenExternal(r.sourceUrl)
            }}
            className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md bg-surface/90 text-text-dim shadow-soft hover:text-text"
            title="Open source"
          >
            <ExternalLink size={11} />
          </button>
        )}
      </div>
      {(r.author || (showSourceBadge && r.source)) && (
        <div className="pointer-events-none absolute inset-x-2 top-2 flex items-center justify-between text-[9px] uppercase tracking-wide text-white/80 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="truncate rounded-sm bg-black/50 px-1.5 py-0.5 backdrop-blur-sm">
            {capitalize(r.source)}
          </span>
          {r.author && (
            <span className="truncate rounded-sm bg-black/50 px-1.5 py-0.5 backdrop-blur-sm">
              {r.author}
            </span>
          )}
        </div>
      )}
    </motion.div>
  )
})

export function ResultGrid({
  results,
  insertingId,
  onInsert,
  onOpenExternal,
  showSourceBadge
}: ResultGridProps): JSX.Element {
  const anyInserting = insertingId !== null
  const showBadge = !!showSourceBadge
  return (
    <div className="mt-2 columns-2 gap-2 [column-fill:_balance]">
      {results.map((r, idx) => (
        <ResultTile
          key={r.id}
          r={r}
          idx={idx}
          isInserting={insertingId === r.id}
          anyInserting={anyInserting}
          showSourceBadge={showBadge}
          onInsert={onInsert}
          onOpenExternal={onOpenExternal}
        />
      ))}
    </div>
  )
}
