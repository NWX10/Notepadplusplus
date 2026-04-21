import { create } from 'zustand'
import { ipc } from '@/lib/ipc'
import type { FolderMeta, LibraryIndex, ScriptId, ScriptMeta } from '@shared/types'

interface LibraryState {
  folders: FolderMeta[]
  scripts: ScriptMeta[]
  loading: boolean
  loaded: boolean
  load(): Promise<void>
  refresh(): Promise<void>
  createScript(input?: { title?: string; folderId?: string | null }): Promise<ScriptMeta>
  renameScript(id: ScriptId, title: string): Promise<ScriptMeta>
  deleteScript(id: ScriptId): Promise<void>
  moveScript(id: ScriptId, folderId: string | null): Promise<ScriptMeta>
  createFolder(input: { name: string; parentId?: string | null }): Promise<FolderMeta>
  renameFolder(id: string, name: string): Promise<FolderMeta>
  deleteFolder(id: string): Promise<void>
  patchScriptMeta(meta: ScriptMeta): void
}

function applyIndex(index: LibraryIndex): Pick<LibraryState, 'folders' | 'scripts'> {
  return {
    folders: index.folders,
    scripts: index.scripts.slice().sort((a, b) => b.updatedAt - a.updatedAt)
  }
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  folders: [],
  scripts: [],
  loading: false,
  loaded: false,
  async load() {
    if (get().loaded || get().loading) return
    set({ loading: true })
    try {
      const idx = await ipc.library.list()
      set({ ...applyIndex(idx), loading: false, loaded: true })
    } catch {
      set({ loading: false, loaded: true })
    }
  },
  async refresh() {
    const idx = await ipc.library.list()
    set(applyIndex(idx))
  },
  async createScript(input) {
    const meta = await ipc.library.createScript({ title: input?.title, folderId: input?.folderId ?? null })
    set((s) => ({ scripts: [meta, ...s.scripts] }))
    return meta
  },
  async renameScript(id, title) {
    const meta = await ipc.library.renameScript({ id, title })
    set((s) => ({ scripts: s.scripts.map((x) => (x.id === id ? meta : x)) }))
    return meta
  },
  async deleteScript(id) {
    await ipc.library.deleteScript({ id })
    set((s) => ({ scripts: s.scripts.filter((x) => x.id !== id) }))
  },
  async moveScript(id, folderId) {
    const meta = await ipc.library.moveScript({ id, folderId })
    set((s) => ({ scripts: s.scripts.map((x) => (x.id === id ? meta : x)) }))
    return meta
  },
  async createFolder(input) {
    const folder = await ipc.library.createFolder(input)
    set((s) => ({ folders: [...s.folders, folder] }))
    return folder
  },
  async renameFolder(id, name) {
    const folder = await ipc.library.renameFolder({ id, name })
    set((s) => ({ folders: s.folders.map((f) => (f.id === id ? folder : f)) }))
    return folder
  },
  async deleteFolder(id) {
    await ipc.library.deleteFolder({ id })
    set((s) => ({
      folders: s.folders.filter((f) => f.id !== id),
      scripts: s.scripts.map((x) => (x.folderId === id ? { ...x, folderId: null } : x))
    }))
  },
  patchScriptMeta(meta) {
    set((s) => ({
      scripts: s.scripts.some((x) => x.id === meta.id)
        ? s.scripts.map((x) => (x.id === meta.id ? meta : x))
        : [meta, ...s.scripts]
    }))
  }
}))
