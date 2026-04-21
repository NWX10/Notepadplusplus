import { create } from 'zustand'
import { ipc } from '@/lib/ipc'
import type { OverlayDoc, ScriptDoc, ScriptId, ScriptMeta } from '@shared/types'

export interface TabState {
  id: ScriptId
  meta: ScriptMeta
  content: unknown
  overlay: OverlayDoc | null
  dirty: boolean
  saving: boolean
  loadedAt: number
}

interface TabsState {
  tabs: TabState[]
  activeId: ScriptId | null
  maxTabs: number
  open(id: ScriptId): Promise<void>
  setActive(id: ScriptId): void
  close(id: ScriptId): void
  closeOthers(id: ScriptId): void
  closeAll(): void
  reorder(from: number, to: number): void
  updateContent(id: ScriptId, content: unknown): void
  updateOverlay(id: ScriptId, overlay: OverlayDoc | null): void
  markSaved(id: ScriptId, meta: ScriptMeta): void
  setSaving(id: ScriptId, saving: boolean): void
  setMeta(id: ScriptId, meta: ScriptMeta): void
}

export const useTabsStore = create<TabsState>((set, get) => ({
  tabs: [],
  activeId: null,
  maxTabs: 12,
  async open(id) {
    const existing = get().tabs.find((t) => t.id === id)
    if (existing) {
      set({ activeId: id })
      return
    }
    const lib = await ipc.library.list()
    const meta = lib.scripts.find((s) => s.id === id)
    let newTab: TabState
    if (meta?.kind === 'pdf') {
      newTab = {
        id,
        meta,
        content: null,
        overlay: null,
        dirty: false,
        saving: false,
        loadedAt: Date.now()
      }
    } else {
      const doc: ScriptDoc = await ipc.files.readScript({ id })
      newTab = {
        id,
        meta: doc.meta,
        content: doc.content,
        overlay: doc.overlay,
        dirty: false,
        saving: false,
        loadedAt: Date.now()
      }
    }
    set((s) => {
      let tabs = [...s.tabs, newTab]
      if (tabs.length > s.maxTabs) {
        const sorted = tabs
          .filter((t) => t.id !== id && !t.dirty)
          .sort((a, b) => a.loadedAt - b.loadedAt)
        const evict = sorted[0]
        if (evict) tabs = tabs.filter((t) => t.id !== evict.id)
      }
      return { tabs, activeId: id }
    })
  },
  setActive(id) {
    if (get().tabs.some((t) => t.id === id)) {
      set((s) => ({
        activeId: id,
        tabs: s.tabs.map((t) => (t.id === id ? { ...t, loadedAt: Date.now() } : t))
      }))
    }
  },
  close(id) {
    set((s) => {
      const idx = s.tabs.findIndex((t) => t.id === id)
      if (idx === -1) return s
      const tabs = s.tabs.filter((t) => t.id !== id)
      let activeId = s.activeId
      if (activeId === id) {
        activeId = tabs[Math.max(0, idx - 1)]?.id ?? tabs[0]?.id ?? null
      }
      return { tabs, activeId }
    })
  },
  closeOthers(id) {
    set((s) => ({ tabs: s.tabs.filter((t) => t.id === id), activeId: id }))
  },
  closeAll() {
    set({ tabs: [], activeId: null })
  },
  reorder(from, to) {
    set((s) => {
      const next = [...s.tabs]
      const [moved] = next.splice(from, 1)
      if (!moved) return s
      next.splice(to, 0, moved)
      return { tabs: next }
    })
  },
  updateContent(id, content) {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, content, dirty: true } : t))
    }))
  },
  updateOverlay(id, overlay) {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, overlay, dirty: true } : t))
    }))
  },
  markSaved(id, meta) {
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id ? { ...t, dirty: false, saving: false, meta } : t
      )
    }))
  },
  setSaving(id, saving) {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, saving } : t))
    }))
  },
  setMeta(id, meta) {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, meta } : t))
    }))
  }
}))
