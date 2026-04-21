import { create } from 'zustand'

interface EditorPanelsState {
  grammarOpen: boolean
  translateOpen: boolean
  settingsOpen: boolean
  penMode: boolean
  focusMode: boolean
  commandOpen: boolean
  switcherOpen: boolean
  shortcutsOpen: boolean
  imageSearchOpen: boolean
  imageSearchSeed: string | null
  findMode: 'find' | 'replace' | null
  setGrammarOpen(v: boolean): void
  setTranslateOpen(v: boolean): void
  setSettingsOpen(v: boolean): void
  setPenMode(v: boolean): void
  setFocusMode(v: boolean): void
  setCommandOpen(v: boolean): void
  setSwitcherOpen(v: boolean): void
  setShortcutsOpen(v: boolean): void
  setImageSearchOpen(v: boolean, seed?: string): void
  setFindMode(v: 'find' | 'replace' | null): void
  togglePenMode(): void
  toggleGrammar(): void
  toggleTranslate(): void
  toggleCommand(): void
  toggleSwitcher(): void
  toggleShortcuts(): void
  toggleImageSearch(seed?: string): void
  toggleFind(mode: 'find' | 'replace'): void
  closeAll(): void
}

export const useEditorPanels = create<EditorPanelsState>((set) => ({
  grammarOpen: false,
  translateOpen: false,
  settingsOpen: false,
  penMode: false,
  focusMode: false,
  commandOpen: false,
  switcherOpen: false,
  shortcutsOpen: false,
  imageSearchOpen: false,
  imageSearchSeed: null,
  findMode: null,
  setGrammarOpen: (v) => set({ grammarOpen: v }),
  setTranslateOpen: (v) => set({ translateOpen: v }),
  setSettingsOpen: (v) => set({ settingsOpen: v }),
  setPenMode: (v) => set({ penMode: v }),
  setFocusMode: (v) => set({ focusMode: v }),
  setCommandOpen: (v) => set({ commandOpen: v }),
  setSwitcherOpen: (v) => set({ switcherOpen: v }),
  setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
  setImageSearchOpen: (v, seed) =>
    set({ imageSearchOpen: v, imageSearchSeed: v ? seed ?? null : null }),
  setFindMode: (v) => set({ findMode: v }),
  togglePenMode: () => set((s) => ({ penMode: !s.penMode })),
  toggleGrammar: () => set((s) => ({ grammarOpen: !s.grammarOpen, translateOpen: false })),
  toggleTranslate: () => set((s) => ({ translateOpen: !s.translateOpen, grammarOpen: false })),
  toggleCommand: () => set((s) => ({ commandOpen: !s.commandOpen, switcherOpen: false })),
  toggleSwitcher: () => set((s) => ({ switcherOpen: !s.switcherOpen, commandOpen: false })),
  toggleShortcuts: () => set((s) => ({ shortcutsOpen: !s.shortcutsOpen })),
  toggleImageSearch: (seed) =>
    set((s) => ({
      imageSearchOpen: !s.imageSearchOpen,
      imageSearchSeed: !s.imageSearchOpen ? seed ?? null : null
    })),
  toggleFind: (mode) =>
    set((s) => ({ findMode: s.findMode === mode ? null : mode })),
  closeAll: () =>
    set({
      grammarOpen: false,
      translateOpen: false,
      settingsOpen: false,
      commandOpen: false,
      switcherOpen: false,
      shortcutsOpen: false,
      imageSearchOpen: false,
      imageSearchSeed: null,
      penMode: false,
      findMode: null
    })
}))
