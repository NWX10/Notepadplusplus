import type { Editor } from '@tiptap/react'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code,
  Image as ImageIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Heading1,
  Heading2,
  Heading3,
  Link as LinkIcon,
  Highlighter,
  Palette,
  Undo,
  Redo,
  Type,
  Languages,
  Pen,
  CheckCircle2,
  PenSquare,
  Eye,
  EyeOff,
  ListTodo,
  ClipboardPaste,
  Search,
  Sparkles,
  ImagePlus
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'
import { ColorSwatch } from '@/components/ui/ColorSwatch'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FontPicker } from './FontPicker'
import { FontSizePicker } from './FontSizePicker'
import { COLOR_SWATCHES, HIGHLIGHT_SWATCHES, clampFontSize } from '@/lib/fonts'
import { useEditorPanels } from '@/store/editor'
import { memo, useState } from 'react'
import { useTabsStore } from '@/store/tabs'
import {
  applyImage as applyImageCmd,
  applyLink as applyLinkCmd,
  isActive as isActiveFn,
  isActiveAttrs as isActiveAttrsFn,
  pasteClipboardImage
} from './editorActions'

interface ToolbarProps {
  editor: Editor | null
}

export const Toolbar = memo(function Toolbar({ editor }: ToolbarProps) {
  const toggleGrammar = useEditorPanels((s) => s.toggleGrammar)
  const toggleTranslate = useEditorPanels((s) => s.toggleTranslate)
  const togglePenMode = useEditorPanels((s) => s.togglePenMode)
  const penMode = useEditorPanels((s) => s.penMode)
  const focusMode = useEditorPanels((s) => s.focusMode)
  const setFocusMode = useEditorPanels((s) => s.setFocusMode)
  const setFindMode = useEditorPanels((s) => s.setFindMode)
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen)
  const toggleImageSearch = useEditorPanels((s) => s.toggleImageSearch)
  const imageSearchOpen = useEditorPanels((s) => s.imageSearchOpen)
  const activeTab = useTabsStore((s) => s.tabs.find((t) => t.id === s.activeId) ?? null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkValue, setLinkValue] = useState('')
  const [imageOpen, setImageOpen] = useState(false)
  const [imageValue, setImageValue] = useState('')

  if (!editor) return null

  const isActive = (name: string, attrs?: Record<string, unknown>): boolean =>
    isActiveFn(editor, name, attrs)
  const isActiveAttrs = (attrs: Record<string, unknown>): boolean =>
    isActiveAttrsFn(editor, attrs)

  const currentFontFamily =
    (editor.getAttributes('textStyle').fontFamily as string | undefined) ?? ''

  const currentFontSizeRaw = editor.getAttributes('textStyle').fontSize as string | number | undefined
  const currentFontSize = clampFontSize(
    typeof currentFontSizeRaw === 'string'
      ? Number.parseInt(currentFontSizeRaw, 10) || 17
      : (currentFontSizeRaw ?? 17)
  )

  function setFontFamily(family: string) {
    editor!.chain().focus().setFontFamily(family).run()
  }

  function setFontSize(size: number) {
    editor!.chain().focus().setFontSize(`${clampFontSize(size)}px`).run()
  }

  function applyLink() {
    applyLinkCmd(editor, linkValue, true)
    setLinkOpen(false)
    setLinkValue('')
  }

  async function handlePasteClipboardImage() {
    await pasteClipboardImage(editor, activeTab?.id ?? null)
  }

  function applyImage() {
    if (applyImageCmd(editor, imageValue)) {
      setImageOpen(false)
      setImageValue('')
    }
  }

  function setBlockDir(dir: 'ltr' | 'rtl') {
    editor!.commands.setBlockDirection(dir)
  }

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-border bg-surface/40 backdrop-blur-sm">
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
      <div className="mx-1 h-5 w-px bg-border" />

      <FontPicker family={currentFontFamily} onChange={setFontFamily} width={188} />
      <FontSizePicker value={currentFontSize} onChange={setFontSize} width={108} />

      <div className="mx-1 h-5 w-px bg-border" />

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

      <div className="mx-1 h-5 w-px bg-border" />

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

      <div className="mx-1 h-5 w-px bg-border" />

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

      <div className="mx-1 h-5 w-px bg-border" />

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

      <div className="mx-1 h-5 w-px bg-border" />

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

      <div className="mx-1 h-5 w-px bg-border" />

      <Tooltip label="Paste image from clipboard" shortcut="Ctrl+Shift+V">
        <IconButton onClick={handlePasteClipboardImage}>
          <ClipboardPaste size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Insert image from URL">
        <IconButton
          onClick={() => {
            setImageValue('')
            setImageOpen(true)
          }}
        >
          <ImageIcon size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Search images on the web" shortcut="Ctrl+Shift+I">
        <IconButton
          active={imageSearchOpen}
          tone="accent"
          onClick={() => {
            const { from, to } = editor.state.selection
            const seed = to > from ? editor.state.doc.textBetween(from, to, ' ').trim() : undefined
            toggleImageSearch(seed)
          }}
        >
          <ImagePlus size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Insert sketch block">
        <IconButton onClick={() => editor.chain().focus().insertSketch().run()}>
          <PenSquare size={14} />
        </IconButton>
      </Tooltip>

      <div className="mx-1 h-5 w-px bg-border" />

      <Tooltip label="Add link">
        <IconButton
          active={isActive('link')}
          onClick={() => {
            const previous = (editor.getAttributes('link').href as string | undefined) ?? ''
            setLinkValue(previous)
            setLinkOpen(true)
          }}
        >
          <LinkIcon size={14} />
        </IconButton>
      </Tooltip>

      <div className="ml-auto flex items-center gap-0.5">
        <Tooltip label="Find in script" shortcut="Ctrl+F">
          <IconButton onClick={() => setFindMode('find')}>
            <Search size={14} />
          </IconButton>
        </Tooltip>
        <Tooltip label="Command palette" shortcut="Ctrl+K">
          <IconButton onClick={() => setCommandOpen(true)}>
            <Sparkles size={14} />
          </IconButton>
        </Tooltip>
        <div className="mx-1 h-5 w-px bg-border" />
        <Tooltip label="Pen mode (overlay)" shortcut="Ctrl+Shift+P">
          <IconButton active={penMode} tone="accent" onClick={togglePenMode}>
            <Pen size={14} />
          </IconButton>
        </Tooltip>
        <Tooltip label={focusMode ? 'Exit focus mode' : 'Focus mode'} shortcut="F11">
          <IconButton active={focusMode} onClick={() => setFocusMode(!focusMode)}>
            {focusMode ? <Eye size={14} /> : <EyeOff size={14} />}
          </IconButton>
        </Tooltip>
        <Tooltip label="Grammar" shortcut="Ctrl+G">
          <IconButton tone="accent" onClick={toggleGrammar}>
            <CheckCircle2 size={14} />
          </IconButton>
        </Tooltip>
        <Tooltip label="Translate" shortcut="Ctrl+T">
          <IconButton tone="accent" onClick={toggleTranslate}>
            <Languages size={14} />
          </IconButton>
        </Tooltip>
      </div>

      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Insert link"
        description="Paste a URL to link the current selection. Leave empty to remove the link."
        width={460}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            {linkValue.trim() && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setLinkValue('')
                  editor!.chain().focus().unsetLink().run()
                  setLinkOpen(false)
                }}
              >
                Remove link
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={applyLink}>
              Apply
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[11px] uppercase tracking-wider text-text-mute">URL</label>
          <input
            autoFocus
            value={linkValue}
            onChange={(e) => setLinkValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyLink()
              }
              if (e.key === 'Escape') setLinkOpen(false)
            }}
            placeholder="https://example.com"
            className="w-full bg-surface-2 border border-border-strong rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
          />
          <p className="text-[11px] text-text-mute">
            Tip: select text first, then add the link to wrap that text.
          </p>
        </div>
      </Modal>

      <Modal
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        title="Insert image"
        description="Paste an image URL, or use Ctrl+V / drag &amp; drop to paste from clipboard."
        width={460}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setImageOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={applyImage} disabled={!imageValue.trim()}>
              Insert
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[11px] uppercase tracking-wider text-text-mute">Image URL</label>
          <input
            autoFocus
            value={imageValue}
            onChange={(e) => setImageValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyImage()
              }
              if (e.key === 'Escape') setImageOpen(false)
            }}
            placeholder="https://example.com/image.png"
            className="w-full bg-surface-2 border border-border-strong rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
          />
          <p className="text-[11px] text-text-mute">
            Tip: paste images directly with Ctrl+V or drag them into the editor — they'll be saved alongside this script.
          </p>
        </div>
      </Modal>
    </div>
  )
})
