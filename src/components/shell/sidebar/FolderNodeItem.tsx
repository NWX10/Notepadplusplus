import { type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import * as DM from '@radix-ui/react-dropdown-menu'
import {
  ChevronDown,
  ChevronRight,
  FilePlus,
  Folder,
  MoreHorizontal,
  Pencil,
  Trash2
} from 'lucide-react'
import type { FolderNode } from './types'

interface Props {
  node: FolderNode
  depth: number
  isCollapsed: boolean
  isRenaming: boolean
  renameValue: string
  setRenameValue(v: string): void
  onCommitRename(): void
  onCancelRename(): void
  onToggleCollapsed(): void
  onStartRename(): void
  onNewScript(): void
  onAskDelete(): void
  children?: ReactNode
}

export function FolderNodeItem({
  node,
  depth,
  isCollapsed,
  isRenaming,
  renameValue,
  setRenameValue,
  onCommitRename,
  onCancelRename,
  onToggleCollapsed,
  onStartRename,
  onNewScript,
  onAskDelete,
  children
}: Props): JSX.Element {
  return (
    <div className="group/folder">
      <div
        className="flex items-center gap-1 rounded-md px-1.5 py-1 cursor-pointer text-text-dim hover:text-text"
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={onToggleCollapsed}
        onDoubleClick={(e) => {
          e.stopPropagation()
          onStartRename()
        }}
      >
        {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
        <Folder size={13} className="text-accent/80" />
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
            className="flex-1 bg-surface-3 rounded px-1 py-0.5 text-text outline-none text-[13px]"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="text-[12px] uppercase tracking-wide truncate flex-1">
            {node.folder.name}
          </span>
        )}
        <span className="text-[10px] text-text-mute">
          {node.scripts.length > 0 ? node.scripts.length : ''}
        </span>
        <DM.Root>
          <DM.Trigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="opacity-0 group-hover/folder:opacity-100 focus-visible:opacity-100 p-0.5 rounded hover:bg-surface-3 ml-1 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
              aria-label="Folder options"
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
                onSelect={onNewScript}
              >
                <FilePlus size={12} /> New script here
              </DM.Item>
              <DM.Item
                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
                onSelect={onStartRename}
              >
                <Pencil size={12} /> Rename
              </DM.Item>
              <DM.Separator className="h-px bg-border my-1" />
              <DM.Item
                className="flex items-center gap-2 px-2 py-1.5 rounded text-danger hover:bg-danger/10 cursor-default outline-none"
                onSelect={onAskDelete}
              >
                <Trash2 size={12} /> Delete folder
              </DM.Item>
            </DM.Content>
          </DM.Portal>
        </DM.Root>
      </div>
      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
