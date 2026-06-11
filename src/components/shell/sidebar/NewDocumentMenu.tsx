import * as DM from '@radix-ui/react-dropdown-menu'
import { FileText, FileType2, FilePlus, Upload } from 'lucide-react'

interface Props {
  onNewScript(): void
  onNewPdf(): void
  onImportPdf(): void
}

export function NewDocumentMenu({ onNewScript, onNewPdf, onImportPdf }: Props): JSX.Element {
  return (
    <DM.Root>
      <DM.Trigger asChild>
        <button
          className="p-1 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
          aria-label="New document"
        >
          <FilePlus size={14} />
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
            <FileText size={12} /> New script
            <span className="ml-auto text-text-mute text-[11px]">Ctrl+N</span>
          </DM.Item>
          <DM.Item
            className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
            onSelect={onNewPdf}
          >
            <FileType2 size={12} /> Blank PDF
          </DM.Item>
          <DM.Item
            className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-surface-3 cursor-default outline-none"
            onSelect={onImportPdf}
          >
            <Upload size={12} /> Import PDF…
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}
