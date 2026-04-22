import { useMemo } from 'react'
import {
  FilePlus,
  FolderPlus,
  FileType2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  CheckCircle2,
  Languages,
  Pen,
  Eye,
  EyeOff,
  Keyboard,
  FolderOpen,
  Download,
  Upload,
  Sparkles,
  Pin,
  Replace,
  Trash2,
  Save,
  PenSquare,
  ClipboardPaste,
  ImagePlus
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import type { PaletteItem } from './CommandPalette'
import { useEditorPanels } from '@/store/editor'
import { useLibraryStore } from '@/store/library'
import { useTabsStore } from '@/store/tabs'
import { useSettingsStore } from '@/store/settings'
import { ipc } from '@/lib/ipc'
import { editorToFormat } from '@/lib/export'
import { fileToDoc } from '@/lib/import'
import { toast } from '@/store/toasts'
import { confirm } from '@/store/confirm'

const EMPTY_PINNED: string[] = []

export function useLibraryCommands() {
  const createScript = useLibraryStore((s) => s.createScript)
  const createFolder = useLibraryStore((s) => s.createFolder)
  const setSwitcherOpen = useEditorPanels((s) => s.setSwitcherOpen)
  const openTab = useTabsStore((s) => s.open)

  return useMemo<PaletteItem[]>(() => {
    return [
      {
        id: 'new-script',
        label: 'New script',
        description: 'Create a blank script and open it',
        shortcut: 'Ctrl+N',
        icon: <FilePlus size={13} />,
        group: 'Library',
        perform: async () => {
          const meta = await createScript({})
          await openTab(meta.id)
        }
      },
      {
        id: 'new-folder',
        label: 'New folder',
        description: 'Organize scripts into a new folder',
        shortcut: 'Ctrl+Shift+N',
        icon: <FolderPlus size={13} />,
        group: 'Library',
        perform: async () => {
          const meta = await createFolder({ name: 'New Folder' })
          window.dispatchEvent(new CustomEvent('app:focusFolder', { detail: { id: meta.id } }))
        }
      },
      {
        id: 'switch-script',
        label: 'Switch to script…',
        description: 'Find and open any script in your library',
        shortcut: 'Ctrl+P',
        icon: <Search size={13} />,
        group: 'Library',
        perform: () => setSwitcherOpen(true)
      },
      {
        id: 'reveal-library',
        label: 'Reveal library folder in file explorer',
        icon: <FolderOpen size={13} />,
        group: 'Library',
        perform: () => ipc.library.revealLibrary()
      },
      {
        id: 'import-pdf',
        label: 'Import a PDF file',
        description: 'Open a PDF and add annotations, highlights, drawings, and pages',
        icon: <Upload size={13} />,
        group: 'Library',
        keywords: 'pdf import open study read annotate',
        perform: async () => {
          try {
            const meta = await ipc.pdf.importFromDisk({ folderId: null })
            if (!meta) return
            await useLibraryStore.getState().load()
            await openTab(meta.id)
            toast.success('PDF imported', meta.title)
          } catch (err) {
            toast.error('Could not open PDF', (err as Error).message)
          }
        }
      },
      {
        id: 'new-pdf',
        label: 'New blank PDF',
        description: 'Start a new PDF document with a blank page',
        icon: <FileType2 size={13} />,
        group: 'Library',
        keywords: 'pdf blank new page',
        perform: async () => {
          try {
            const meta = await ipc.pdf.createBlank({ title: 'New PDF', folderId: null })
            await useLibraryStore.getState().load()
            await openTab(meta.id)
          } catch (err) {
            toast.error('Could not create PDF', (err as Error).message)
          }
        }
      }
    ]
  }, [createScript, createFolder, setSwitcherOpen, openTab])
}

export function useExportImportCommands(editor: Editor | null) {
  const tabs = useTabsStore((s) => s.tabs)
  const activeId = useTabsStore((s) => s.activeId)
  const activeTab = tabs.find((t) => t.id === activeId) ?? null
  const createScript = useLibraryStore((s) => s.createScript)
  const openTab = useTabsStore((s) => s.open)

  return useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = []

    if (editor && activeTab) {
      list.push({
        id: 'export-md',
        label: 'Export current script as Markdown',
        icon: <Download size={13} />,
        group: 'Export & Import',
        keywords: 'export markdown md save as',
        perform: async () => {
          const text = editorToFormat(editor, 'md')
          const r = await ipc.files.exportScript({
            id: activeTab.id,
            format: 'md',
            contents: text,
            defaultName: activeTab.meta.title
          })
          if (r) toast.success('Exported as Markdown', r.savedTo)
        }
      })
      list.push({
        id: 'export-html',
        label: 'Export current script as HTML',
        icon: <Download size={13} />,
        group: 'Export & Import',
        perform: async () => {
          const text = editorToFormat(editor, 'html', activeTab.meta.title)
          const r = await ipc.files.exportScript({
            id: activeTab.id,
            format: 'html',
            contents: text,
            defaultName: activeTab.meta.title
          })
          if (r) toast.success('Exported as HTML', r.savedTo)
        }
      })
      list.push({
        id: 'export-txt',
        label: 'Export current script as plain text',
        icon: <Download size={13} />,
        group: 'Export & Import',
        perform: async () => {
          const text = editorToFormat(editor, 'txt')
          const r = await ipc.files.exportScript({
            id: activeTab.id,
            format: 'txt',
            contents: text,
            defaultName: activeTab.meta.title
          })
          if (r) toast.success('Exported as text', r.savedTo)
        }
      })
    }

    list.push({
      id: 'import-file',
      label: 'Import a file as a new script',
      shortcut: 'Ctrl+O',
      icon: <Upload size={13} />,
      group: 'Export & Import',
      keywords: 'import open file md txt html',
      perform: async () => {
        const r = await ipc.files.importScript()
        if (!r) return
        const doc = fileToDoc(r.content, r.format)
        const meta = await createScript({ title: r.title })
        await ipc.files.writeScript({ id: meta.id, content: doc, meta: { title: r.title } })
        await openTab(meta.id)
        toast.success('Imported', r.title)
      }
    })

    return list
  }, [editor, activeTab, createScript, openTab])
}

export function useCurrentScriptCommands(editor: Editor | null) {
  const tabs = useTabsStore((s) => s.tabs)
  const activeId = useTabsStore((s) => s.activeId)
  const activeTab = tabs.find((t) => t.id === activeId) ?? null
  const deleteScript = useLibraryStore((s) => s.deleteScript)
  const closeTab = useTabsStore((s) => s.close)
  const togglePinned = useSettingsStore((s) => s.togglePinned)
  const pinnedIds = useSettingsStore((s) => s.settings?.pinnedIds) ?? EMPTY_PINNED

  return useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = []

    if (activeTab && editor) {
      list.push({
        id: 'save',
        label: 'Save current script',
        shortcut: 'Ctrl+S',
        icon: <Save size={13} />,
        group: 'Current script',
        perform: async () => {
          const content = editor.getJSON()
          try {
            const meta = await ipc.files.writeScript({ id: activeTab.id, content })
            useTabsStore.getState().markSaved(activeTab.id, meta)
            useLibraryStore.getState().patchScriptMeta(meta)
            toast.success('Saved')
          } catch (err) {
            toast.error('Could not save', (err as Error).message)
          }
        }
      })
      list.push({
        id: 'insert-sketch',
        label: 'Insert sketch block',
        icon: <PenSquare size={13} />,
        group: 'Current script',
        perform: () => {
          editor.chain().focus().insertSketch().run()
        }
      })
      list.push({
        id: 'paste-image',
        label: 'Paste image from clipboard',
        shortcut: 'Ctrl+Shift+V',
        icon: <ClipboardPaste size={13} />,
        group: 'Current script',
        perform: async () => {
          const result = await ipc.clipboard.readImage({ id: activeTab.id })
          if (!result) {
            toast.warn('No image in clipboard')
            return
          }
          editor.chain().focus().setImage({ src: result.url }).run()
        }
      })
    }

    if (activeTab) {
      const isPinned = pinnedIds.includes(activeTab.id)
      list.push({
        id: 'pin-toggle',
        label: isPinned ? 'Unpin from sidebar top' : 'Pin to sidebar top',
        icon: <Pin size={13} />,
        group: 'Current script',
        perform: () => togglePinned(activeTab.id)
      })
      list.push({
        id: 'close-tab',
        label: 'Close current tab',
        shortcut: 'Ctrl+W',
        icon: <Trash2 size={13} />,
        group: 'Current script',
        perform: () => closeTab(activeTab.id)
      })
      list.push({
        id: 'delete-script',
        label: 'Delete current script',
        icon: <Trash2 size={13} />,
        group: 'Current script',
        perform: async () => {
          const ok = await confirm({
            title: `Delete "${activeTab.meta.title || 'Untitled'}"?`,
            description: 'This will permanently delete the script and its assets. This action cannot be undone.',
            tone: 'danger',
            confirmLabel: 'Delete forever'
          })
          if (!ok) return
          closeTab(activeTab.id)
          await deleteScript(activeTab.id)
          toast.info('Script deleted')
        }
      })
    }

    return list
  }, [editor, activeTab, pinnedIds, closeTab, deleteScript, togglePinned])
}

export function usePdfCommands() {
  const tabs = useTabsStore((s) => s.tabs)
  const activeId = useTabsStore((s) => s.activeId)
  const activeTab = tabs.find((t) => t.id === activeId) ?? null

  return useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = []

    if (activeTab && activeTab.meta.kind === 'pdf') {
      list.push({
        id: 'pdf-add-page',
        label: 'PDF: add blank page',
        description: 'Insert a blank page after the current one',
        icon: <FilePlus size={13} />,
        group: 'PDF',
        perform: async () => {
          try {
            const result = await ipc.pdf.addPage({ id: activeTab.id })
            toast.success('Page added', `Now ${result.pageCount} pages`)
          } catch (err) {
            toast.error('Add page failed', (err as Error).message)
          }
        }
      })
      list.push({
        id: 'pdf-export',
        label: 'PDF: export with annotations',
        description: 'Save a flattened copy with all your highlights, notes, and drawings',
        icon: <Download size={13} />,
        group: 'PDF',
        perform: async () => {
          try {
            const r = await ipc.pdf.exportFlattened({
              id: activeTab.id,
              defaultName: activeTab.meta.title
            })
            if (r) toast.success('Exported PDF', r.savedTo)
          } catch (err) {
            toast.error('Export failed', (err as Error).message)
          }
        }
      })
    }

    return list
  }, [activeTab])
}

export function useViewCommands() {
  const tabs = useTabsStore((s) => s.tabs)
  const closeAllTabs = useTabsStore((s) => s.closeAll)
  const settings = useSettingsStore((s) => s.settings)
  const updateSettings = useSettingsStore((s) => s.update)
  const focusMode = useEditorPanels((s) => s.focusMode)
  const setFocusMode = useEditorPanels((s) => s.setFocusMode)
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen)
  const setSettingsOpen = useEditorPanels((s) => s.setSettingsOpen)

  return useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = []

    if (tabs.length > 0) {
      list.push({
        id: 'close-all-tabs',
        label: 'Close all tabs',
        icon: <Trash2 size={13} />,
        group: 'View',
        perform: () => closeAllTabs()
      })
    }

    const sidebarVisible = settings?.showSidebar ?? true
    list.push({
      id: 'toggle-sidebar',
      label: sidebarVisible ? 'Hide sidebar' : 'Show sidebar',
      shortcut: 'Ctrl+B',
      icon: sidebarVisible ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />,
      group: 'View',
      perform: () => updateSettings({ showSidebar: !sidebarVisible })
    })
    list.push({
      id: 'focus',
      label: focusMode ? 'Exit focus mode' : 'Enter focus mode',
      shortcut: 'F11',
      icon: focusMode ? <Eye size={13} /> : <EyeOff size={13} />,
      group: 'View',
      perform: () => setFocusMode(!focusMode)
    })
    list.push({
      id: 'shortcuts',
      label: 'Show keyboard shortcuts',
      shortcut: 'Ctrl+/',
      icon: <Keyboard size={13} />,
      group: 'View',
      perform: () => setShortcutsOpen(true)
    })
    list.push({
      id: 'settings',
      label: 'Open settings',
      shortcut: 'Ctrl+,',
      icon: <Settings size={13} />,
      group: 'View',
      perform: () => setSettingsOpen(true)
    })
    list.push({
      id: 'about',
      label: 'About Notepad++ Creator',
      icon: <Sparkles size={13} />,
      group: 'View',
      perform: () => setSettingsOpen(true)
    })

    return list
  }, [
    tabs.length,
    closeAllTabs,
    settings?.showSidebar,
    updateSettings,
    focusMode,
    setFocusMode,
    setShortcutsOpen,
    setSettingsOpen
  ])
}

export function useEditCommands() {
  const setFindMode = useEditorPanels((s) => s.setFindMode)

  return useMemo<PaletteItem[]>(() => {
    return [
      {
        id: 'find',
        label: 'Find in current script',
        shortcut: 'Ctrl+F',
        icon: <Search size={13} />,
        group: 'Edit',
        perform: () => setFindMode('find')
      },
      {
        id: 'replace',
        label: 'Find & replace',
        shortcut: 'Ctrl+H',
        icon: <Replace size={13} />,
        group: 'Edit',
        perform: () => setFindMode('replace')
      }
    ]
  }, [setFindMode])
}

export function useToolsCommands(editor: Editor | null) {
  const toggleGrammar = useEditorPanels((s) => s.toggleGrammar)
  const toggleTranslate = useEditorPanels((s) => s.toggleTranslate)
  const togglePenMode = useEditorPanels((s) => s.togglePenMode)
  const toggleImageSearch = useEditorPanels((s) => s.toggleImageSearch)

  return useMemo<PaletteItem[]>(() => {
    return [
      {
        id: 'grammar',
        label: 'Toggle grammar panel',
        shortcut: 'Ctrl+G',
        icon: <CheckCircle2 size={13} />,
        group: 'Tools',
        perform: () => toggleGrammar()
      },
      {
        id: 'translate',
        label: 'Toggle translate panel',
        shortcut: 'Ctrl+T',
        icon: <Languages size={13} />,
        group: 'Tools',
        perform: () => toggleTranslate()
      },
      {
        id: 'pen-mode',
        label: 'Toggle pen mode (overlay drawing)',
        shortcut: 'Ctrl+Shift+P',
        icon: <Pen size={13} />,
        group: 'Tools',
        perform: () => togglePenMode()
      },
      {
        id: 'image-search',
        label: 'Search images on the web',
        description: 'Find images from Pinterest, Cosmos, and Unsplash',
        shortcut: 'Ctrl+Shift+I',
        icon: <ImagePlus size={13} />,
        group: 'Tools',
        keywords: 'pinterest cosmos unsplash inspiration photo picture',
        perform: () => {
          let seed: string | undefined
          if (editor) {
            const { from, to } = editor.state.selection
            if (to > from) {
              const text = editor.state.doc.textBetween(from, to, ' ').trim()
              if (text) seed = text.slice(0, 80)
            }
          }
          toggleImageSearch(seed)
        }
      }
    ]
  }, [editor, toggleGrammar, toggleTranslate, togglePenMode, toggleImageSearch])
}
