import { useTabsStore } from '@/store/tabs'
import { useShallow } from 'zustand/react/shallow'
import { AnimatePresence, motion } from 'framer-motion'
import { X, FileType2, FileText } from 'lucide-react'
import { cn } from '@/lib/cn'

export function TabBar() {
  // ⚡ Bolt: Select only IDs with useShallow to prevent TabBar from re-rendering
  // when individual tab contents update during keystrokes.
  const tabIds = useTabsStore(useShallow((s) => s.tabs.map((t) => t.id)))
  const activeId = useTabsStore((s) => s.activeId)

  if (tabIds.length === 0) return null

  return (
    <div className="flex items-end gap-0.5 px-2 pt-1.5 bg-bg border-b border-border overflow-x-auto">
      <AnimatePresence initial={false}>
        {tabIds.map((id) => (
          <TabItem key={id} id={id} active={id === activeId} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function TabItem({ id, active }: { id: string; active: boolean }) {
  const setActive = useTabsStore((s) => s.setActive)
  const close = useTabsStore((s) => s.close)

  // ⚡ Bolt: Extract only primitive properties needed for rendering this tab item.
  // This isolates renders to metadata or dirty state changes, ignoring content edits.
  const tabData = useTabsStore(
    useShallow((s) => {
      const t = s.tabs.find((x) => x.id === id)
      return t ? { meta: t.meta, dirty: t.dirty } : null
    })
  )

  if (!tabData) return null

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8, width: 0 }}
      animate={{ opacity: 1, y: 0, width: 'auto' }}
      exit={{ opacity: 0, y: 6, width: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className={cn(
        'group relative flex items-center gap-2 px-3 py-1.5 rounded-t-lg cursor-pointer',
        'min-w-[120px] max-w-[220px] flex-shrink-0',
        'border-t border-l border-r border-border',
        active
          ? 'bg-surface text-text border-b-transparent'
          : 'bg-bg text-text-dim hover:text-text hover:bg-surface-2/60 border-transparent'
      )}
      onClick={() => setActive(id)}
    >
      {active && (
        <motion.span
          layoutId="tab-indicator"
          className="absolute left-2 right-2 top-0 h-[2px] bg-accent rounded-full"
        />
      )}
      {tabData.meta.kind === 'pdf' ? (
        <FileType2
          size={11}
          className={cn(
            'flex-shrink-0',
            active ? 'text-accent' : 'text-orange-300/80'
          )}
        />
      ) : (
        <FileText
          size={11}
          className={cn('flex-shrink-0', active ? 'text-accent/80' : 'text-text-mute')}
        />
      )}
      <span className="truncate text-xs flex-1 select-none">
        {tabData.meta.title || 'Untitled'}
        {tabData.dirty && <span className="ml-1 text-warn">•</span>}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation()
          close(id)
        }}
        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-surface-3 hover:text-text"
        aria-label={`Close ${tabData.meta.title}`}
      >
        <X size={11} />
      </button>
    </motion.div>
  )
}
