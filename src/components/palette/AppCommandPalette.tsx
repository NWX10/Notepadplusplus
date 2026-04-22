import { useMemo } from 'react'
import type { Editor } from '@tiptap/react'
import { CommandPalette, type PaletteItem } from './CommandPalette'
import {
  useLibraryCommands,
  useExportImportCommands,
  useCurrentScriptCommands,
  usePdfCommands,
  useViewCommands,
  useEditCommands,
  useToolsCommands
} from './commands'

interface AppCommandPaletteProps {
  open: boolean
  onClose(): void
  editor: Editor | null
}

export function AppCommandPalette({ open, onClose, editor }: AppCommandPaletteProps) {
  const libraryCommands = useLibraryCommands()
  const exportImportCommands = useExportImportCommands(editor)
  const currentScriptCommands = useCurrentScriptCommands(editor)
  const pdfCommands = usePdfCommands()
  const viewCommands = useViewCommands()
  const editCommands = useEditCommands()
  const toolsCommands = useToolsCommands(editor)

  const items = useMemo<PaletteItem[]>(() => {
    return [
      ...libraryCommands,
      ...exportImportCommands,
      ...currentScriptCommands,
      ...pdfCommands,
      ...viewCommands,
      ...editCommands,
      ...toolsCommands
    ]
  }, [
    libraryCommands,
    exportImportCommands,
    currentScriptCommands,
    pdfCommands,
    viewCommands,
    editCommands,
    toolsCommands
  ])

  return <CommandPalette open={open} onClose={onClose} items={items} />
}
