import { useEditor, EditorContent, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import FontFamily from '@tiptap/extension-font-family'
import TextAlign from '@tiptap/extension-text-align'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { useEffect, useMemo, useRef } from 'react'
import { ImageFloat } from './extensions/ImageFloat'
import { ClipboardImage } from './extensions/ClipboardImage'
import { InlineSketch } from './extensions/InlineSketch'
import { FontSize } from './extensions/FontSize'
import { BlockDirection } from './extensions/BlockDirection'
import { SearchHighlight } from './extensions/SearchHighlight'
import { ipc } from '@/lib/ipc'
import type { ScriptId } from '@shared/types'
import { getAutoDetectedBlockDirection, type BlockDirectionValue } from '@/lib/languages'
import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import { makeGrammarPlugin } from '../grammar/decorations'
import { ImageBubbleMenu } from './ImageBubbleMenu'
import { EditorContextMenu } from './EditorContextMenu'

interface EditorComponentProps {
  scriptId: ScriptId
  initialContent: unknown
  onChange(content: unknown): void
  onEditorReady(editor: Editor): void
  defaultFontFamily?: string
  defaultFontSizePx?: number
  spellcheck?: boolean
  pageWidthPx?: number
  lineHeight?: number
  autoRtlDetect?: boolean
}

const GrammarDecorations = Extension.create({
  name: 'grammarDecorations',
  addProseMirrorPlugins(): Plugin[] {
    return [makeGrammarPlugin()]
  }
})

const ImageAlignmentShortcuts = Extension.create({
  name: 'imageAlignmentShortcuts',
  addKeyboardShortcuts() {
    return {
      'Mod-Alt-l': () => {
        return this.editor.commands.updateAttributes('image', { align: 'left' })
      },
      'Mod-Alt-r': () => {
        return this.editor.commands.updateAttributes('image', { align: 'right' })
      },
      'Mod-Alt-c': () => {
        return this.editor.commands.updateAttributes('image', { align: null })
      }
    }
  }
})

export function EditorComponent({
  scriptId,
  initialContent,
  onChange,
  onEditorReady,
  defaultFontFamily,
  defaultFontSizePx,
  spellcheck = false,
  pageWidthPx = 840,
  lineHeight = 1.7,
  autoRtlDetect = true
}: EditorComponentProps) {
  const lastScriptIdRef = useRef<ScriptId>(scriptId)
  const autoRtlDetectRef = useRef(autoRtlDetect)

  useEffect(() => {
    autoRtlDetectRef.current = autoRtlDetect
  }, [autoRtlDetect])

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: { HTMLAttributes: { class: 'tiptap-codeblock' } }
      }),
      Underline,
      TextStyle,
      FontFamily.configure({ types: ['textStyle'] }),
      FontSize,
      Color.configure({ types: ['textStyle'] }),
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      BlockDirection,
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      Placeholder.configure({
        placeholder: 'Start writing your script... press / for commands, paste images, or use the toolbar above.'
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      ImageFloat,
      InlineSketch,
      ClipboardImage.configure({
        scriptId,
        async onSave({ bytesBase64, ext }) {
          return ipc.files.saveAsset({ id: scriptId, bytesBase64, ext })
        },
        async onClipboard() {
          return ipc.clipboard.readImage({ id: scriptId })
        }
      }),
      ImageAlignmentShortcuts,
      GrammarDecorations,
      SearchHighlight
    ],
    [scriptId]
  )

  const editor = useEditor(
    {
      extensions,
      content: (initialContent as never) ?? { type: 'doc', content: [{ type: 'paragraph' }] },
      autofocus: 'end',
      editorProps: {
        attributes: {
          class: 'prose-invert max-w-none focus:outline-none',
          spellcheck: spellcheck ? 'true' : 'false'
        },
        handleKeyDown(_view, event) {
          if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'p') {
            event.preventDefault()
            const ev = new CustomEvent('app:togglePen')
            window.dispatchEvent(ev)
            return true
          }
          return false
        }
      },
      onUpdate({ editor: ed, transaction }) {
        onChange(ed.getJSON())
        if (transaction.docChanged && !transaction.getMeta('autoDir')) {
          const sel = ed.state.selection
          const node = sel.$from.parent
          if (
            node &&
            (node.type.name === 'paragraph' || node.type.name === 'heading') &&
            node.textContent.length > 0
          ) {
            const rawDir = (node.attrs as { dir?: unknown }).dir
            const currentDir: BlockDirectionValue =
              rawDir === 'ltr' || rawDir === 'rtl' ? rawDir : null
            const desired = getAutoDetectedBlockDirection({
              text: node.textContent,
              currentDir,
              enabled: autoRtlDetectRef.current
            })
            if (desired !== currentDir && (currentDir === null || currentDir === 'rtl')) {
              const tr = ed.state.tr.setNodeMarkup(sel.$from.before(), null, {
                ...node.attrs,
                dir: desired
              })
              tr.setMeta('autoDir', true)
              ed.view.dispatch(tr)
            }
          }
        }
      },
      onCreate({ editor: ed }) {
        onEditorReady(ed)
        const isEmpty = ed.state.doc.textContent.trim().length === 0
        if (isEmpty && defaultFontFamily) {
          ed.chain().focus().setFontFamily(defaultFontFamily).run()
        }
        if (isEmpty && defaultFontSizePx) {
          ed.chain().focus().setFontSize(`${defaultFontSizePx}px`).run()
        }
      }
    },
    [scriptId]
  )

  useEffect(() => {
    if (!editor) return
    if (lastScriptIdRef.current === scriptId) return
    lastScriptIdRef.current = scriptId
    editor.commands.setContent(
      (initialContent as never) ?? { type: 'doc', content: [{ type: 'paragraph' }] },
      false
    )
  }, [editor, initialContent, scriptId])

  useEffect(() => {
    if (editor) onEditorReady(editor)
  }, [editor, onEditorReady])

  return (
    <div className="relative h-full w-full overflow-y-auto bg-aurora">
      <EditorContextMenu editor={editor}>
        <div
          className="mx-auto min-h-full"
          style={{ maxWidth: `${pageWidthPx}px`, lineHeight }}
        >
          <EditorContent editor={editor} className="min-h-full" />
        </div>
      </EditorContextMenu>
      {editor && !editor.isDestroyed && <ImageBubbleMenu editor={editor} />}
    </div>
  )
}
