import { useEffect } from 'react'
import type { Editor } from '@tiptap/react'
import { useEditorPanels } from '@/store/editor'
import type { TabState } from '@/store/tabs'
import { useSettingsStore } from '@/store/settings'
import { ipc } from '@/lib/ipc'
import { toast } from '@/store/toasts'
import { editorToFormat } from '@/lib/export'

interface ShortcutDeps {
  editor: Editor | null
  activeTab: TabState | null
  cycleTab(delta: number): void
  closeTab(id: string): void
  saveContent(id: string, content: unknown): Promise<void>
  newScript(): void
  newFolder(): void
  importScript(): void
}

function isInEditableField(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable
}

function isInsideEditor(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el?.closest('.ProseMirror')
}

function isPlainInput(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'
}

export function useGlobalShortcuts({
  editor,
  activeTab,
  cycleTab,
  closeTab,
  saveContent,
  newScript,
  newFolder,
  importScript
}: ShortcutDeps): void {
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      const target = e.target as HTMLElement | null
      const inEditableField = isInEditableField(target)
      const mod = e.ctrlKey || e.metaKey
      const lowerKey = e.key.length === 1 ? e.key.toLowerCase() : e.key

      // ===== Editor undo/redo =====
      if (mod && lowerKey === 'z' && editor) {
        if (!isPlainInput(target) && !isInsideEditor(target)) {
          e.preventDefault()
          if (e.shiftKey) editor.chain().focus().redo().run()
          else editor.chain().focus().undo().run()
          return
        }
      }
      if (mod && lowerKey === 'y' && editor) {
        if (!isPlainInput(target) && !isInsideEditor(target)) {
          e.preventDefault()
          editor.chain().focus().redo().run()
          return
        }
      }

      const panels = useEditorPanels.getState()

      // ===== Open / close common UI =====
      if (mod && lowerKey === 'k' && !inEditableField) {
        e.preventDefault()
        panels.setCommandOpen(true)
        return
      }
      if (mod && lowerKey === 'p' && !e.shiftKey) {
        e.preventDefault()
        panels.setSwitcherOpen(true)
        return
      }
      if (mod && e.key === ',') {
        e.preventDefault()
        panels.setSettingsOpen(true)
        return
      }
      if (mod && e.key === '/') {
        e.preventDefault()
        panels.setShortcutsOpen(true)
        return
      }

      // ===== Find / replace =====
      if (mod && lowerKey === 'f') {
        e.preventDefault()
        panels.setFindMode('find')
        return
      }
      if (mod && lowerKey === 'h') {
        e.preventDefault()
        panels.setFindMode('replace')
        return
      }

      // ===== Tools =====
      if (mod && lowerKey === 'g') {
        e.preventDefault()
        panels.toggleGrammar()
        return
      }
      if (mod && lowerKey === 't') {
        e.preventDefault()
        panels.toggleTranslate()
        return
      }
      if (mod && !e.shiftKey && lowerKey === 'n') {
        e.preventDefault()
        newScript()
        return
      }
      if (mod && e.shiftKey && lowerKey === 'n') {
        e.preventDefault()
        newFolder()
        return
      }
      if (mod && lowerKey === 'b' && !inEditableField) {
        e.preventDefault()
        const current = useSettingsStore.getState().settings?.showSidebar ?? true
        void useSettingsStore.getState().update({ showSidebar: !current })
        return
      }

      // ===== Image clipboard / search =====
      if (mod && e.shiftKey && lowerKey === 'v' && activeTab && editor) {
        e.preventDefault()
        void (async () => {
          try {
            const result = await ipc.clipboard.readImage({ id: activeTab.id })
            if (!result) {
              toast.warn('No image in clipboard')
              return
            }
            editor.chain().focus().setImage({ src: result.url }).run()
          } catch (err) {
            toast.error('Could not read clipboard', (err as Error).message)
          }
        })()
        return
      }
      if (mod && e.shiftKey && lowerKey === 'i') {
        e.preventDefault()
        let seed: string | undefined
        if (editor) {
          const { from, to } = editor.state.selection
          if (to > from) {
            const text = editor.state.doc.textBetween(from, to, ' ').trim()
            if (text) seed = text.slice(0, 80)
          }
        }
        panels.toggleImageSearch(seed)
        return
      }

      // ===== Files =====
      if (mod && lowerKey === 'o' && !e.shiftKey) {
        e.preventDefault()
        importScript()
        return
      }
      if (mod && lowerKey === 'e' && activeTab && editor) {
        e.preventDefault()
        const text = editorToFormat(editor, 'md')
        void ipc.files
          .exportScript({
            id: activeTab.id,
            format: 'md',
            contents: text,
            defaultName: activeTab.meta.title
          })
          .then((r) => {
            if (r) toast.success('Exported as Markdown', r.savedTo)
          })
        return
      }
      if (mod && lowerKey === 's' && activeTab && editor) {
        e.preventDefault()
        const content = editor.getJSON()
        void saveContent(activeTab.id, content).then(() => toast.success('Saved'))
        return
      }
      if (mod && lowerKey === 'w' && activeTab) {
        e.preventDefault()
        closeTab(activeTab.id)
        return
      }
      if (mod && e.key === 'Tab') {
        e.preventDefault()
        cycleTab(e.shiftKey ? -1 : 1)
        return
      }

      // ===== View =====
      if (e.key === 'F11') {
        e.preventDefault()
        const focus = useEditorPanels.getState().focusMode
        useEditorPanels.getState().setFocusMode(!focus)
        return
      }
      if (e.key === 'Escape') {
        const live = useEditorPanels.getState()
        if (live.penMode) {
          live.setPenMode(false)
          return
        }
        if (live.imageSearchOpen) {
          live.setImageSearchOpen(false)
          return
        }
        if (live.findMode) {
          live.setFindMode(null)
          return
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // We intentionally only re-bind when stable callbacks/dependencies change. State reads use store getters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, activeTab?.id, cycleTab, closeTab, saveContent, newScript, newFolder, importScript])
}

