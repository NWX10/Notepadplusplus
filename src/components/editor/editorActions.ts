/**
 * Shared helpers used by both `Toolbar` and `EditorContextMenu` so they don't
 * each redefine the same Tiptap glue. Pure functions only — no React state.
 *
 * Components own their UI state (link/image dialogs); this module owns the
 * "what does this command do to the editor" logic.
 */

import type { Editor } from '@tiptap/react'
import type { ScriptId } from '@shared/types'
import { ipc } from '@/lib/ipc'
import { toast } from '@/store/toasts'

export function isActive(
  editor: Editor | null,
  name: string,
  attrs?: Record<string, unknown>
): boolean {
  if (!editor) return false
  return attrs ? editor.isActive(name, attrs as never) : editor.isActive(name)
}

export function isActiveAttrs(
  editor: Editor | null,
  attrs: Record<string, unknown>
): boolean {
  if (!editor) return false
  return editor.isActive(attrs as never)
}

export function hasSelection(editor: Editor | null): boolean {
  if (!editor) return false
  const { from, to } = editor.state.selection
  return from !== to
}

export function getSelectedText(editor: Editor | null): string {
  if (!editor) return ''
  const { from, to } = editor.state.selection
  if (from === to) return ''
  return editor.state.doc.textBetween(from, to, ' ')
}

export function applyLink(editor: Editor | null, rawUrl: string, openInNewTab = false): void {
  if (!editor) return
  const url = rawUrl.trim()
  if (!url) {
    editor.chain().focus().unsetLink().run()
    return
  }
  const opts = openInNewTab ? { href: url, target: '_blank' } : { href: url }
  editor.chain().focus().extendMarkRange('link').setLink(opts).run()
}

export function applyImage(editor: Editor | null, rawUrl: string): boolean {
  if (!editor) return false
  const url = rawUrl.trim()
  if (!url) return false
  editor.chain().focus().setImage({ src: url }).run()
  return true
}

export async function pasteClipboardImage(
  editor: Editor | null,
  activeTabId: ScriptId | null,
  options?: { silentNoTab?: boolean }
): Promise<boolean> {
  if (!editor) return false
  if (!activeTabId) {
    if (!options?.silentNoTab) {
      toast.info('Open a script first to paste an image')
    }
    return false
  }
  try {
    const result = await ipc.clipboard.readImage({ id: activeTabId })
    if (!result) {
      toast.info('Clipboard has no image', 'Copy an image first, then try again.')
      return false
    }
    editor.chain().focus().setImage({ src: result.url }).run()
    return true
  } catch (err) {
    toast.error('Could not paste image', (err as Error).message)
    return false
  }
}

export async function copySelectionToClipboard(editor: Editor | null): Promise<void> {
  if (!editor) return
  const text = getSelectedText(editor)
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  } catch {
    document.execCommand('copy')
  }
}

export async function cutSelectionToClipboard(editor: Editor | null): Promise<void> {
  if (!editor) return
  const text = getSelectedText(editor)
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    editor.chain().focus().deleteSelection().run()
  } catch {
    document.execCommand('cut')
  }
}

export async function pasteTextFromClipboard(editor: Editor | null): Promise<void> {
  if (!editor) return
  try {
    const text = await navigator.clipboard.readText()
    if (text) editor.chain().focus().insertContent(text).run()
  } catch {
    document.execCommand('paste')
  }
}

export function speakText(text: string): boolean {
  if (!text.trim()) return false
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    window.speechSynthesis.speak(u)
    return true
  } catch {
    return false
  }
}
