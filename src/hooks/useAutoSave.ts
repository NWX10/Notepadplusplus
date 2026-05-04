import { useCallback, useEffect, useRef } from 'react'
import { ipc } from '@/lib/ipc'
import { debounce } from '@/lib/debounce'
import { log } from '@/lib/logger'
import { toast } from '@/store/toasts'
import { useTabsStore } from '@/store/tabs'
import { useLibraryStore } from '@/store/library'
import type { OverlayDoc, ScriptId } from '@shared/types'

interface UseAutoSaveResult {
  saveContent(id: ScriptId, content: unknown): Promise<void>
  scheduleContent(id: ScriptId, content: unknown): void
  scheduleOverlay(id: ScriptId, overlay: OverlayDoc | null): void
}

/**
 * Centralizes the debounced auto-saving logic for script content and drawing overlays.
 * Flushes pending writes before removing savers (tab closed) or clearing maps (debounce interval change)
 * so work is not lost when the timer has not fired yet.
 */
export function useAutoSave(autoSaveDebounceMs: number, liveTabIds: ScriptId[]): UseAutoSaveResult {
  const setSaving = useTabsStore((s) => s.setSaving)
  const markSaved = useTabsStore((s) => s.markSaved)
  const patchScriptMeta = useLibraryStore((s) => s.patchScriptMeta)

  type ContentSaver = ((c: unknown) => void) & { cancel(): void; flush(): void }
  type OverlaySaver = ((o: OverlayDoc | null) => void) & { cancel(): void; flush(): void }

  const contentSavers = useRef<Map<ScriptId, ContentSaver>>(new Map())
  const overlaySavers = useRef<Map<ScriptId, OverlaySaver>>(new Map())

  const saveContent = useCallback(
    async (id: ScriptId, content: unknown) => {
      try {
        setSaving(id, true)
        const meta = await ipc.files.writeScript({ id, content })
        markSaved(id, meta)
        patchScriptMeta(meta)
      } catch (err) {
        log.error('autoSave', 'content save failed', err)
        setSaving(id, false)
        toast.error('Could not save script')
      }
    },
    [setSaving, markSaved, patchScriptMeta]
  )

  // Reset debouncers when interval changes.
  useEffect(() => {
    contentSavers.current.forEach((d) => {
      d.flush()
      d.cancel()
    })
    contentSavers.current.clear()
    overlaySavers.current.forEach((d) => {
      d.flush()
      d.cancel()
    })
    overlaySavers.current.clear()
  }, [autoSaveDebounceMs])

  // Drop savers for tabs that no longer exist.
  useEffect(() => {
    const live = new Set(liveTabIds)
    for (const id of Array.from(contentSavers.current.keys())) {
      if (!live.has(id)) {
        const saver = contentSavers.current.get(id)
        saver?.flush()
        saver?.cancel()
        contentSavers.current.delete(id)
      }
    }
    for (const id of Array.from(overlaySavers.current.keys())) {
      if (!live.has(id)) {
        const saver = overlaySavers.current.get(id)
        saver?.flush()
        saver?.cancel()
        overlaySavers.current.delete(id)
      }
    }
  }, [liveTabIds])

  const scheduleContent = useCallback(
    (id: ScriptId, content: unknown) => {
      let saver = contentSavers.current.get(id)
      if (!saver) {
        saver = debounce((c: unknown) => saveContent(id, c), autoSaveDebounceMs)
        contentSavers.current.set(id, saver)
      }
      saver(content)
    },
    [autoSaveDebounceMs, saveContent]
  )

  const scheduleOverlay = useCallback(
    (id: ScriptId, overlay: OverlayDoc | null) => {
      let saver = overlaySavers.current.get(id)
      if (!saver) {
        saver = debounce(async (o: OverlayDoc | null) => {
          try {
            await ipc.files.writeOverlay({ id, overlay: o })
          } catch (err) {
            log.error('autoSave', 'overlay save failed', err)
          }
        }, autoSaveDebounceMs)
        overlaySavers.current.set(id, saver)
      }
      saver(overlay)
    },
    [autoSaveDebounceMs]
  )

  return { saveContent, scheduleContent, scheduleOverlay }
}
