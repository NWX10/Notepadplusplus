import { memo } from 'react'
import { motion } from 'framer-motion'
import * as DM from '@radix-ui/react-dropdown-menu'
import {
  Download,
  FileText,
  FileType2,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Trash2
} from 'lucide-react'
import { cn } from '@/lib/cn'
import type { SidebarScriptItem } from './types'

interface Props {
  s: SidebarScriptItem
  depth: number
  pinnedSection?: boolean
  isOpen: boolean
  isActive: boolean
  isPinned: boolean
  isRenaming: boolean
  renameValue: string
  setRenameValue(v: string): void
  onCommitRename(): void
  onCancelRename(): void
  onStartRename(): void
  onOpen(): void
  onTogglePin(): void
  onAskDelete(): void
  onExport(format: 'md' | 'txt' | 'html'): void
  onExportPdfFlattened(): void
}

export const ScriptItem = memo(function ScriptItem({
  s,
  depth,
  pinnedSection,
  isOpen,
  isActive,
  isPinned,
  isRenaming,
  renameValue,
  setRenameValue,
  onCommitRename,
  onCancelRename,
  onStartRename,
  onOpen,
  onTogglePin,
  onAskDelete,
  onExport,
  onExportPdfFlattened
}: Props): JSX.Element {
  const isPdf = s.kind === 'pdf'
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      className="group relative"
    >
      <div
        className={cn(
          'flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px] cursor-pointer transition-colors',
          isActive
            ? 'bg-accent/15 text-text'
            : isOpen
              ? 'text-text hover:bg-surface-2'
              : 'text-text-dim hover:bg-surface-2 hover:text-text'
        )}
        style={{ paddingLeft: 8 + depth * 14 }}
        onDoubleClick={onStartRename}
        onClick={onOpen}
      >
        {isPinned && pinnedSection ? (
          <Pin size={11} className="flex-shrink-0 text-accent" />
        ) : isPdf ? (
          <FileType2
            size={13}
            className={cn('flex-shrink-0', isActive ? 'text-accent' : 'text-orange-300/80')}
          />
        ) : (
          <FileText
            size={13}
            className={cn('flex-shrink-0', isActive ? 'text-accent' : 'opacity-70')}
          />
        )}
        {isRenaming ? (
          <input
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={onCommitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onCommitRename()
              else if (e.key === 'Escape') onCancelRename()
            }}
            className="flex-1 bg-surface-3 rounded px-1 py-0.5 text-text outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="truncate flex-1">{s.title || 'Untitled'}</span>
        )}
        <DM.Root>
          <DM.Trigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 focus-visible:opacity-100 p-0.5 rounded hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
              aria-label="Script options"
            >
              <MoreHorizontal size={13} />
            </button>
          </DM.Trigger>
          <DM.Portal>
            <DM.Content
              align="end"
              sideOffset={4}
              className="glass rounded-lg shadow-soft p-1 z-50 text-sm min-w-[180px]"
            >
              <DM.Item
                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                onSelect={onStartRename}
              >
                <Pencil size={12} /> Rename
              </DM.Item>
              <DM.Item
                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                onSelect={onTogglePin}
              >
                {isPinned ? <PinOff size={12} /> : <Pin size={12} />}
                {isPinned ? 'Unpin' : 'Pin to top'}
              </DM.Item>
              {!isPdf ? (
                <DM.Sub>
                  <DM.SubTrigger className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none">
                    <Download size={12} /> Export as
                    <span className="ml-auto text-text-mute">›</span>
                  </DM.SubTrigger>
                  <DM.Portal>
                    <DM.SubContent
                      sideOffset={4}
                      className="glass rounded-lg shadow-soft p-1 z-50 text-sm min-w-[140px]"
                    >
                      <DM.Item
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                        onSelect={() => onExport('md')}
                      >
                        Markdown (.md)
                      </DM.Item>
                      <DM.Item
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                        onSelect={() => onExport('html')}
                      >
                        HTML (.html)
                      </DM.Item>
                      <DM.Item
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                        onSelect={() => onExport('txt')}
                      >
                        Plain text (.txt)
                      </DM.Item>
                    </DM.SubContent>
                  </DM.Portal>
                </DM.Sub>
              ) : (
                <DM.Item
                  className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                  onSelect={onExportPdfFlattened}
                >
                  <Download size={12} /> Export with annotations…
                </DM.Item>
              )}
              <DM.Separator className="h-px bg-border my-1" />
              <DM.Item
                className="flex items-center gap-2 px-2 py-1.5 rounded text-danger hover:bg-danger/10 cursor-default outline-none"
                onSelect={onAskDelete}
              >
                <Trash2 size={12} /> Delete
              </DM.Item>
            </DM.Content>
          </DM.Portal>
        </DM.Root>
      </div>
    </motion.div>
  )
})
