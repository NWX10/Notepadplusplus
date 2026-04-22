import type { Editor } from '@tiptap/react'
import { Undo, Redo } from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'

interface HistoryGroupProps {
  editor: Editor
}

export function HistoryGroup({ editor }: HistoryGroupProps) {
  return (
    <>
      <Tooltip label="Undo" shortcut="Ctrl+Z">
        <IconButton onClick={() => editor.chain().focus().undo().run()}>
          <Undo size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Redo" shortcut="Ctrl+Y">
        <IconButton onClick={() => editor.chain().focus().redo().run()}>
          <Redo size={14} />
        </IconButton>
      </Tooltip>
    </>
  )
}
