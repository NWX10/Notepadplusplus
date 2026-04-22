import type { Editor } from '@tiptap/react'
import { memo } from 'react'
import { useEditorPanels } from '@/store/editor'
import {
  isActive as isActiveFn,
  isActiveAttrs as isActiveAttrsFn,
} from './editorActions'

import { ToolbarDivider } from './toolbar/ToolbarDivider'
import { HistoryGroup } from './toolbar/HistoryGroup'
import { FontGroup } from './toolbar/FontGroup'
import { FormatGroup } from './toolbar/FormatGroup'
import { BlockGroup } from './toolbar/BlockGroup'
import { InsertGroup } from './toolbar/InsertGroup'
import { ModeGroup } from './toolbar/ModeGroup'

interface ToolbarProps {
  editor: Editor | null
}

export const Toolbar = memo(function Toolbar({ editor }: ToolbarProps) {
  const toggleImageSearch = useEditorPanels((s) => s.toggleImageSearch)
  const imageSearchOpen = useEditorPanels((s) => s.imageSearchOpen)

  if (!editor) return null

  const isActive = (name: string, attrs?: Record<string, unknown>): boolean =>
    isActiveFn(editor, name, attrs)
  const isActiveAttrs = (attrs: Record<string, unknown>): boolean =>
    isActiveAttrsFn(editor, attrs)

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-border bg-surface/40 backdrop-blur-sm">
      <HistoryGroup editor={editor} />
      <ToolbarDivider />

      <FontGroup editor={editor} />
      <ToolbarDivider />

      <FormatGroup editor={editor} isActive={isActive} />
      <ToolbarDivider />

      <BlockGroup editor={editor} isActive={isActive} isActiveAttrs={isActiveAttrs} />
      <ToolbarDivider />

      <InsertGroup editor={editor} isActive={isActive} imageSearchOpen={imageSearchOpen} toggleImageSearch={toggleImageSearch} />

      <ModeGroup />
    </div>
  )
})
