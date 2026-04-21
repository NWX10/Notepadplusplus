import { BubbleMenu, type Editor } from '@tiptap/react'
import { AlignCenter, AlignLeft, AlignRight, Trash2 } from 'lucide-react'
import { cn } from '@/lib/cn'

interface ImageBubbleMenuProps {
  editor: Editor | null
}

export function ImageBubbleMenu({ editor }: ImageBubbleMenuProps) {
  if (!editor) return null
  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ editor: ed }) => ed.isActive('image')}
      tippyOptions={{ duration: 120, placement: 'top' }}
      className="glass rounded-md shadow-soft px-1 py-1 flex items-center gap-0.5"
    >
      <Btn
        active={editor.getAttributes('image').align === 'left'}
        onClick={() => editor.chain().focus().updateAttributes('image', { align: 'left' }).run()}
        title="Float left"
      >
        <AlignLeft size={13} />
      </Btn>
      <Btn
        active={!editor.getAttributes('image').align}
        onClick={() => editor.chain().focus().updateAttributes('image', { align: null }).run()}
        title="Inline"
      >
        <AlignCenter size={13} />
      </Btn>
      <Btn
        active={editor.getAttributes('image').align === 'right'}
        onClick={() => editor.chain().focus().updateAttributes('image', { align: 'right' }).run()}
        title="Float right"
      >
        <AlignRight size={13} />
      </Btn>
      <div className="mx-0.5 h-5 w-px bg-border" />
      <Btn tone="danger" onClick={() => editor.chain().focus().deleteSelection().run()} title="Remove">
        <Trash2 size={13} />
      </Btn>
    </BubbleMenu>
  )
}

function Btn({
  children,
  onClick,
  title,
  active,
  tone
}: {
  children: React.ReactNode
  onClick(): void
  title: string
  active?: boolean
  tone?: 'danger'
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'h-7 w-7 rounded flex items-center justify-center transition-colors',
        tone === 'danger' && 'text-danger hover:bg-danger/10',
        !tone && (active ? 'bg-accent/20 text-accent' : 'text-text-dim hover:text-text hover:bg-surface-3')
      )}
    >
      {children}
    </button>
  )
}
