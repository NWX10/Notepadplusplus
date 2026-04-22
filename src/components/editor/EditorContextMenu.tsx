import { memo, useCallback, useState, type ReactNode } from 'react'
import * as CM from '@radix-ui/react-context-menu'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Highlighter,
  Type,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link as LinkIcon,
  Unlink,
  Image as ImageIcon,
  ImagePlus,
  ClipboardPaste,
  PenSquare,
  Search,
  Languages,
  Sparkles,
  Pen,
  Eye,
  Settings as SettingsIcon,
  Scissors,
  Copy,
  ClipboardList,
  ChevronRight,
  Check,
  Trash2,
  Replace,
  ArrowLeftRight,
  ArrowRightLeft,
  Keyboard
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import { useEditorPanels } from '@/store/editor'
import { useTabsStore } from '@/store/tabs'
import { toast } from '@/store/toasts'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import {
  applyImage as applyImageCmd,
  applyLink as applyLinkCmd,
  copySelectionToClipboard,
  cutSelectionToClipboard,
  getSelectedText,
  hasSelection as hasSelectionFn,
  isActive as isActiveFn,
  isActiveAttrs as isActiveAttrsFn,
  pasteClipboardImage,
  pasteTextFromClipboard,
  speakText
} from './editorActions'

interface EditorContextMenuProps {
  editor: Editor | null
  children: ReactNode
}

const itemCls =
  'flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm hover:bg-surface-3 focus:bg-surface-3 cursor-default outline-none data-[disabled]:opacity-40 data-[disabled]:pointer-events-none select-none'
const subTriggerCls = `${itemCls} data-[state=open]:bg-surface-3`
const checkCls = 'ml-auto opacity-90'
const shortcutCls = 'ml-auto text-[11px] text-text-mute tabular-nums'
const contentCls =
  'glass rounded-lg shadow-soft p-1 z-[60] text-text min-w-[220px] border border-border-strong/40 backdrop-blur-xl'
const separatorCls = 'h-px bg-border my-1 mx-1'

export const EditorContextMenu = memo(function EditorContextMenu({ editor, children }: EditorContextMenuProps) {
  const setFindMode = useEditorPanels((s) => s.setFindMode)
  const toggleGrammar = useEditorPanels((s) => s.toggleGrammar)
  const toggleTranslate = useEditorPanels((s) => s.toggleTranslate)
  const togglePenMode = useEditorPanels((s) => s.togglePenMode)
  const toggleImageSearch = useEditorPanels((s) => s.toggleImageSearch)
  const penMode = useEditorPanels((s) => s.penMode)
  const focusMode = useEditorPanels((s) => s.focusMode)
  const setFocusMode = useEditorPanels((s) => s.setFocusMode)
  const setSettingsOpen = useEditorPanels((s) => s.setSettingsOpen)
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen)
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen)
  const activeTab = useTabsStore((s) => s.tabs.find((t) => t.id === s.activeId) ?? null)

  const [linkOpen, setLinkOpen] = useState(false)
  const [linkValue, setLinkValue] = useState('')
  const [imageOpen, setImageOpen] = useState(false)
  const [imageValue, setImageValue] = useState('')

  const isActive = useCallback(
    (name: string, attrs?: Record<string, unknown>): boolean => isActiveFn(editor, name, attrs),
    [editor]
  )

  const isActiveAttrs = useCallback(
    (attrs: Record<string, unknown>): boolean => isActiveAttrsFn(editor, attrs),
    [editor]
  )

  const hasSelection = useCallback((): boolean => hasSelectionFn(editor), [editor])

  const selectedText = useCallback((): string => getSelectedText(editor), [editor])

  function run(fn: (chain: ReturnType<NonNullable<typeof editor>['chain']>) => void): void {
    if (!editor) return
    const chain = editor.chain().focus()
    fn(chain)
    chain.run()
  }

  function openLink(): void {
    if (!editor) return
    const existing = (editor.getAttributes('link').href as string) ?? ''
    setLinkValue(existing)
    setLinkOpen(true)
  }

  function applyLink(): void {
    applyLinkCmd(editor, linkValue)
    setLinkOpen(false)
  }

  function applyImage(): void {
    applyImageCmd(editor, imageValue)
    setImageOpen(false)
    setImageValue('')
  }

  function findHere(): void {
    setFindMode('find')
  }

  function translateSelection(): void {
    toggleTranslate()
  }

  function grammarSelection(): void {
    toggleGrammar()
  }

  function speakSelection(): void {
    const text = selectedText() || (editor?.state.doc.textContent ?? '')
    if (!text.trim()) {
      toast.warn('Nothing to read')
      return
    }
    if (!speakText(text)) {
      toast.error('Speech synthesis unavailable')
    }
  }

  if (!editor) {
    return <>{children}</>
  }

  return (
    <>
      <CM.Root>
        <CM.Trigger asChild>{children}</CM.Trigger>
        <CM.Portal>
          <CM.Content className={contentCls} collisionPadding={8}>
            <CM.Item
              className={itemCls}
              disabled={!hasSelection()}
              onSelect={() => void cutSelectionToClipboard(editor)}
            >
              <Scissors size={13} /> Cut
              <span className={shortcutCls}>Ctrl+X</span>
            </CM.Item>
            <CM.Item
              className={itemCls}
              disabled={!hasSelection()}
              onSelect={() => void copySelectionToClipboard(editor)}
            >
              <Copy size={13} /> Copy
              <span className={shortcutCls}>Ctrl+C</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={() => void pasteTextFromClipboard(editor)}>
              <ClipboardList size={13} /> Paste
              <span className={shortcutCls}>Ctrl+V</span>
            </CM.Item>
            <CM.Item
              className={itemCls}
              onSelect={() => void pasteClipboardImage(editor, activeTab?.id ?? null)}
            >
              <ClipboardPaste size={13} /> Paste image
              <span className={shortcutCls}>Ctrl+Shift+V</span>
            </CM.Item>

            <CM.Separator className={separatorCls} />

            <CM.Sub>
              <CM.SubTrigger className={subTriggerCls}>
                <Type size={13} /> Format
                <ChevronRight size={13} className="ml-auto" />
              </CM.SubTrigger>
              <CM.Portal>
                <CM.SubContent className={contentCls} sideOffset={2} alignOffset={-4}>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleBold())}>
                    <Bold size={13} /> Bold
                    {isActive('bold') && <Check size={13} className={checkCls} />}
                    <span className={shortcutCls}>Ctrl+B</span>
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleItalic())}>
                    <Italic size={13} /> Italic
                    {isActive('italic') && <Check size={13} className={checkCls} />}
                    <span className={shortcutCls}>Ctrl+I</span>
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleUnderline())}>
                    <UnderlineIcon size={13} /> Underline
                    {isActive('underline') && <Check size={13} className={checkCls} />}
                    <span className={shortcutCls}>Ctrl+U</span>
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleStrike())}>
                    <Strikethrough size={13} /> Strikethrough
                    {isActive('strike') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleCode())}>
                    <Code size={13} /> Inline code
                    {isActive('code') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleHighlight())}>
                    <Highlighter size={13} /> Highlight
                    {isActive('highlight') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Separator className={separatorCls} />
                  <CM.Item
                    className={itemCls}
                    onSelect={() =>
                      run((c) => c.unsetAllMarks().unsetColor().unsetFontFamily().unsetFontSize())
                    }
                  >
                    <Trash2 size={13} /> Clear formatting
                  </CM.Item>
                </CM.SubContent>
              </CM.Portal>
            </CM.Sub>

            <CM.Sub>
              <CM.SubTrigger className={subTriggerCls}>
                <Heading2 size={13} /> Turn into
                <ChevronRight size={13} className="ml-auto" />
              </CM.SubTrigger>
              <CM.Portal>
                <CM.SubContent className={contentCls} sideOffset={2} alignOffset={-4}>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.setParagraph())}>
                    <Pilcrow size={13} /> Paragraph
                    {isActive('paragraph') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.toggleHeading({ level: 1 }))}
                  >
                    <Heading1 size={13} /> Heading 1
                    {isActive('heading', { level: 1 }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.toggleHeading({ level: 2 }))}
                  >
                    <Heading2 size={13} /> Heading 2
                    {isActive('heading', { level: 2 }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.toggleHeading({ level: 3 }))}
                  >
                    <Heading3 size={13} /> Heading 3
                    {isActive('heading', { level: 3 }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Separator className={separatorCls} />
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleBulletList())}>
                    <List size={13} /> Bulleted list
                    {isActive('bulletList') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleOrderedList())}>
                    <ListOrdered size={13} /> Numbered list
                    {isActive('orderedList') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleTaskList())}>
                    <ListTodo size={13} /> Task list
                    {isActive('taskList') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Separator className={separatorCls} />
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleBlockquote())}>
                    <Quote size={13} /> Quote
                    {isActive('blockquote') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                  <CM.Item className={itemCls} onSelect={() => run((c) => c.toggleCodeBlock())}>
                    <Code size={13} /> Code block
                    {isActive('codeBlock') && <Check size={13} className={checkCls} />}
                  </CM.Item>
                </CM.SubContent>
              </CM.Portal>
            </CM.Sub>

            <CM.Sub>
              <CM.SubTrigger className={subTriggerCls}>
                <AlignLeft size={13} /> Align
                <ChevronRight size={13} className="ml-auto" />
              </CM.SubTrigger>
              <CM.Portal>
                <CM.SubContent className={contentCls} sideOffset={2} alignOffset={-4}>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.setTextAlign('left'))}
                  >
                    <AlignLeft size={13} /> Left
                    {isActiveAttrs({ textAlign: 'left' }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.setTextAlign('center'))}
                  >
                    <AlignCenter size={13} /> Center
                    {isActiveAttrs({ textAlign: 'center' }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.setTextAlign('right'))}
                  >
                    <AlignRight size={13} /> Right
                    {isActiveAttrs({ textAlign: 'right' }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.setTextAlign('justify'))}
                  >
                    <AlignJustify size={13} /> Justify
                    {isActiveAttrs({ textAlign: 'justify' }) && (
                      <Check size={13} className={checkCls} />
                    )}
                  </CM.Item>
                  <CM.Separator className={separatorCls} />
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.setBlockDirection('rtl'))}
                  >
                    <ArrowRightLeft size={13} /> Right-to-left
                  </CM.Item>
                  <CM.Item
                    className={itemCls}
                    onSelect={() => run((c) => c.setBlockDirection('ltr'))}
                  >
                    <ArrowLeftRight size={13} /> Left-to-right
                  </CM.Item>
                </CM.SubContent>
              </CM.Portal>
            </CM.Sub>

            <CM.Separator className={separatorCls} />

            <CM.Item className={itemCls} onSelect={openLink}>
              <LinkIcon size={13} /> {isActive('link') ? 'Edit link…' : 'Add link…'}
            </CM.Item>
            {isActive('link') && (
              <CM.Item className={itemCls} onSelect={() => run((c) => c.unsetLink())}>
                <Unlink size={13} /> Remove link
              </CM.Item>
            )}
            <CM.Item
              className={itemCls}
              onSelect={() => {
                setImageValue('')
                setImageOpen(true)
              }}
            >
              <ImageIcon size={13} /> Insert image…
            </CM.Item>
            <CM.Item
              className={itemCls}
              onSelect={() => {
                const seed = selectedText().trim().slice(0, 80) || undefined
                toggleImageSearch(seed)
              }}
            >
              <ImagePlus size={13} />{' '}
              {hasSelection() ? 'Search images for selection' : 'Search images…'}
              <span className={shortcutCls}>Ctrl+Shift+I</span>
            </CM.Item>
            <CM.Item
              className={itemCls}
              onSelect={() => run((c) => c.insertContent({ type: 'inlineSketch' }))}
            >
              <PenSquare size={13} /> Insert sketch
            </CM.Item>

            <CM.Separator className={separatorCls} />

            <CM.Item className={itemCls} onSelect={findHere}>
              <Search size={13} /> {hasSelection() ? 'Find selection' : 'Find…'}
              <span className={shortcutCls}>Ctrl+F</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={() => setFindMode('replace')}>
              <Replace size={13} /> Find & replace
              <span className={shortcutCls}>Ctrl+H</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={translateSelection}>
              <Languages size={13} /> Translate {hasSelection() ? 'selection' : '…'}
              <span className={shortcutCls}>Ctrl+T</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={grammarSelection}>
              <Sparkles size={13} /> Grammar check
              <span className={shortcutCls}>Ctrl+G</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={speakSelection}>
              <Type size={13} /> Read aloud
            </CM.Item>

            <CM.Separator className={separatorCls} />

            <CM.Item className={itemCls} onSelect={togglePenMode}>
              <Pen size={13} /> {penMode ? 'Exit pen mode' : 'Pen mode'}
              <span className={shortcutCls}>Ctrl+Shift+P</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={() => setFocusMode(!focusMode)}>
              <Eye size={13} /> {focusMode ? 'Exit focus mode' : 'Focus mode'}
              <span className={shortcutCls}>F11</span>
            </CM.Item>

            <CM.Separator className={separatorCls} />

            <CM.Item className={itemCls} onSelect={() => setCommandOpen(true)}>
              <Sparkles size={13} /> Command palette
              <span className={shortcutCls}>Ctrl+K</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={() => setShortcutsOpen(true)}>
              <Keyboard size={13} /> Keyboard shortcuts
              <span className={shortcutCls}>Ctrl+/</span>
            </CM.Item>
            <CM.Item className={itemCls} onSelect={() => setSettingsOpen(true)}>
              <SettingsIcon size={13} /> Settings…
              <span className={shortcutCls}>Ctrl+,</span>
            </CM.Item>
          </CM.Content>
        </CM.Portal>
      </CM.Root>

      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title={isActive('link') ? 'Edit link' : 'Insert link'}
        description="Paste a URL to link the current selection. Leave empty to remove the link."
        width={460}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={applyLink}>
              Apply
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <label className="text-xs text-text-mute uppercase tracking-wider">URL</label>
          <input
            autoFocus
            value={linkValue}
            onChange={(e) => setLinkValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyLink()
            }}
            placeholder="https://example.com"
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border-strong text-sm focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          <div className="text-xs text-text-mute pt-1">
            Tip: select text first, then add the link to wrap that text.
          </div>
        </div>
      </Modal>

      <Modal
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        title="Insert image"
        description="Paste any image URL. Local files can also be dragged into the editor."
        width={460}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setImageOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={applyImage} disabled={!imageValue.trim()}>
              Insert
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <label className="text-xs text-text-mute uppercase tracking-wider">Image URL</label>
          <input
            autoFocus
            value={imageValue}
            onChange={(e) => setImageValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyImage()
            }}
            placeholder="https://… or data:image/…"
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border-strong text-sm focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </Modal>
    </>
  )
})
