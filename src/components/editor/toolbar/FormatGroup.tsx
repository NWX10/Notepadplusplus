import type { Editor } from '@tiptap/react'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Palette,
  Highlighter
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'
import { ColorSwatch } from '@/components/ui/ColorSwatch'
import { COLOR_SWATCHES, HIGHLIGHT_SWATCHES } from '@/lib/fonts'
import { ToolbarDivider } from './ToolbarDivider'

interface FormatGroupProps {
  editor: Editor
  isActive: (name: string, attrs?: Record<string, unknown>) => boolean
}

export function FormatGroup({ editor, isActive }: FormatGroupProps) {
  return (
    <>
      <Tooltip label="Heading 1">
        <IconButton
          active={isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Heading 2">
        <IconButton
          active={isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Heading 3">
        <IconButton
          active={isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 size={14} />
        </IconButton>
      </Tooltip>

      <ToolbarDivider />

      <Tooltip label="Bold" shortcut="Ctrl+B">
        <IconButton active={isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Italic" shortcut="Ctrl+I">
        <IconButton active={isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Underline" shortcut="Ctrl+U">
        <IconButton
          active={isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Strikethrough">
        <IconButton active={isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough size={14} />
        </IconButton>
      </Tooltip>

      <ColorSwatch
        swatches={COLOR_SWATCHES}
        value={(editor.getAttributes('textStyle').color as string | undefined) ?? '#e7e7ee'}
        onChange={(c) => {
          const { from, to } = editor.state.selection
          if (from === to) {
            editor
              .chain()
              .focus()
              .selectAll()
              .setColor(c)
              .setTextSelection({ from, to })
              .run()
          } else {
            editor.chain().focus().setColor(c).run()
          }
        }}
        onClear={() => {
          const { from, to } = editor.state.selection
          if (from === to) {
            editor
              .chain()
              .focus()
              .selectAll()
              .unsetColor()
              .setTextSelection({ from, to })
              .run()
          } else {
            editor.chain().focus().unsetColor().run()
          }
        }}
        trigger={
          <button
            className="h-8 w-8 rounded-md flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-2"
            title="Text color"
          >
            <Palette size={14} />
          </button>
        }
      />
      <ColorSwatch
        swatches={HIGHLIGHT_SWATCHES}
        value={(editor.getAttributes('highlight').color as string | undefined) ?? '#a78bfa44'}
        onChange={(c) => {
          const { from, to } = editor.state.selection
          if (from === to) {
            editor
              .chain()
              .focus()
              .selectAll()
              .setHighlight({ color: c })
              .setTextSelection({ from, to })
              .run()
          } else {
            editor.chain().focus().setHighlight({ color: c }).run()
          }
        }}
        onClear={() => {
          const { from, to } = editor.state.selection
          if (from === to) {
            editor
              .chain()
              .focus()
              .selectAll()
              .unsetHighlight()
              .setTextSelection({ from, to })
              .run()
          } else {
            editor.chain().focus().unsetHighlight().run()
          }
        }}
        trigger={
          <button
            className="h-8 w-8 rounded-md flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-2"
            title="Highlight"
          >
            <Highlighter size={14} />
          </button>
        }
      />
    </>
  )
}
