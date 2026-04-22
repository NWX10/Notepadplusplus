import type { Editor } from '@tiptap/react'
import {
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Code,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Type
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'
import { ToolbarDivider } from './ToolbarDivider'

interface BlockGroupProps {
  editor: Editor
  isActive: (name: string, attrs?: Record<string, unknown>) => boolean
  isActiveAttrs: (attrs: Record<string, unknown>) => boolean
}

export function BlockGroup({ editor, isActive, isActiveAttrs }: BlockGroupProps) {
  function setBlockDir(dir: 'ltr' | 'rtl') {
    editor.commands.setBlockDirection(dir)
  }

  return (
    <>
      <Tooltip label="Bulleted list">
        <IconButton
          active={isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Numbered list">
        <IconButton
          active={isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Task list">
        <IconButton
          active={isActive('taskList')}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <ListTodo size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Quote">
        <IconButton
          active={isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Code block">
        <IconButton
          active={isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <Code size={14} />
        </IconButton>
      </Tooltip>

      <ToolbarDivider />

      <Tooltip label="Align left">
        <IconButton
          active={isActiveAttrs({ textAlign: 'left' })}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          <AlignLeft size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Align center">
        <IconButton
          active={isActiveAttrs({ textAlign: 'center' })}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          <AlignCenter size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Align right">
        <IconButton
          active={isActiveAttrs({ textAlign: 'right' })}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          <AlignRight size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Justify">
        <IconButton
          active={isActiveAttrs({ textAlign: 'justify' })}
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        >
          <AlignJustify size={14} />
        </IconButton>
      </Tooltip>

      <ToolbarDivider />

      <Tooltip label="Right-to-left (Arabic)">
        <IconButton onClick={() => setBlockDir('rtl')}>
          <Type size={14} className="rotate-180" />
        </IconButton>
      </Tooltip>
      <Tooltip label="Left-to-right">
        <IconButton onClick={() => setBlockDir('ltr')}>
          <Type size={14} />
        </IconButton>
      </Tooltip>
    </>
  )
}
