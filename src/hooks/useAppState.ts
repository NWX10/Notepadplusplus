import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";

import { useSettingsStore } from "@/store/settings";
import { useTabsStore } from "@/store/tabs";
import { useShallow } from "zustand/react/shallow";
import { useEditorPanels } from "@/store/editor";
import { useLibraryStore } from "@/store/library";
import { ipc } from "@/lib/ipc";
import { toast } from "@/store/toasts";
import { fileToDoc } from "@/lib/import";
import { findFontFamilyByValue } from "@/lib/fonts";
import { applyAccent } from "@/lib/theme";

import { useAutoSave } from "@/hooks/useAutoSave";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { usePdfFileDrop } from "@/hooks/usePdfFileDrop";

import type { OverlayDoc } from "@shared/types";

export function useAppState() {
  const loadSettings = useSettingsStore((s) => s.load);
  const settings = useSettingsStore((s) => s.settings);
  const loadLibrary = useLibraryStore((s) => s.load);
  const createScript = useLibraryStore((s) => s.createScript);
  const createFolder = useLibraryStore((s) => s.createFolder);

  const activeId = useTabsStore((s) => s.activeId);
  const activeTab = useTabsStore(
    (s) => s.tabs.find((t) => t.id === s.activeId) ?? null,
  );
  // Optimization: Select primitive IDs to prevent useAppState (and the entire App) from re-rendering on keystrokes that update a tab's dirty state.
  const tabIds = useTabsStore(useShallow((s) => s.tabs.map((t) => t.id)));
  const updateContent = useTabsStore((s) => s.updateContent);
  const updateOverlay = useTabsStore((s) => s.updateOverlay);
  const openTab = useTabsStore((s) => s.open);
  const closeTab = useTabsStore((s) => s.close);
  const setActiveTab = useTabsStore((s) => s.setActive);

  const grammarOpen = useEditorPanels((s) => s.grammarOpen);
  const translateOpen = useEditorPanels((s) => s.translateOpen);
  const settingsOpen = useEditorPanels((s) => s.settingsOpen);
  const setSettingsOpen = useEditorPanels((s) => s.setSettingsOpen);
  const penMode = useEditorPanels((s) => s.penMode);
  const focusMode = useEditorPanels((s) => s.focusMode);
  const setPenMode = useEditorPanels((s) => s.setPenMode);
  const commandOpen = useEditorPanels((s) => s.commandOpen);
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen);
  const switcherOpen = useEditorPanels((s) => s.switcherOpen);
  const setSwitcherOpen = useEditorPanels((s) => s.setSwitcherOpen);
  const shortcutsOpen = useEditorPanels((s) => s.shortcutsOpen);
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen);
  const findMode = useEditorPanels((s) => s.findMode);
  const setFindMode = useEditorPanels((s) => s.setFindMode);
  const imageSearchOpen = useEditorPanels((s) => s.imageSearchOpen);
  const imageSearchSeed = useEditorPanels((s) => s.imageSearchSeed);
  const setImageSearchOpen = useEditorPanels((s) => s.setImageSearchOpen);
  const togglePenMode = useEditorPanels((s) => s.togglePenMode);
  const setGrammarOpen = useEditorPanels((s) => s.setGrammarOpen);
  const setTranslateOpen = useEditorPanels((s) => s.setTranslateOpen);

  const [editor, setEditor] = useState<Editor | null>(null);
  const editorsByTab = useRef<Map<string, Editor>>(new Map());

  useEffect(() => {
    void loadSettings();
    void loadLibrary();
  }, [loadSettings, loadLibrary]);

  useEffect(() => {
    setEditor(null);
  }, [activeTab?.id]);

  // Drop stale per-tab editor refs when tabs are closed.
  useEffect(() => {
    const liveIds = new Set(tabIds);
    for (const id of Array.from(editorsByTab.current.keys())) {
      if (!liveIds.has(id)) editorsByTab.current.delete(id);
    }
  }, [tabIds]);

  const autoSaveDebounceMs = settings?.autoSaveDebounceMs ?? 600;
  const { saveContent, scheduleContent, scheduleOverlay } = useAutoSave(
    autoSaveDebounceMs,
    tabIds,
  );

  // Pen mode toggle from anywhere (e.g. status bar)
  useEffect(() => {
    const onPenToggle = (): void => togglePenMode();
    window.addEventListener("app:togglePen", onPenToggle);
    return () => window.removeEventListener("app:togglePen", onPenToggle);
  }, [togglePenMode]);

  const cycleTab = useCallback((delta: number) => {
    // Optimization: Read state directly from the store instead of passing reactive `tabs` to the dependency array,
      // avoiding function recreation and excessive re-binding of global shortcuts.
      const state = useTabsStore.getState();
    if (state.tabs.length === 0) return;
    const idx = state.tabs.findIndex((t) => t.id === state.activeId);
    const next = (idx + delta + state.tabs.length) % state.tabs.length;
    state.setActive(state.tabs[next].id);
  }, []);

  const newScriptHandler = useCallback(async () => {
    const meta = await createScript({});
    await openTab(meta.id);
  }, [createScript, openTab]);

  const newFolderHandler = useCallback(async () => {
    const meta = await createFolder({ name: "New Folder" });
    window.dispatchEvent(
      new CustomEvent("app:focusFolder", { detail: { id: meta.id } }),
    );
    toast.success("Folder created", "Double-click to rename it");
  }, [createFolder]);

  const importHandler = useCallback(async () => {
    const r = await ipc.files.importScript();
    if (!r) return;
    const doc = fileToDoc(r.content, r.format);
    const meta = await createScript({ title: r.title });
    await ipc.files.writeScript({
      id: meta.id,
      content: doc,
      meta: { title: r.title },
    });
    await openTab(meta.id);
    toast.success("Imported", r.title);
  }, [createScript, openTab]);

  const dragActive = usePdfFileDrop();

  useGlobalShortcuts({
    editor,
    activeTab,
    cycleTab,
    closeTab,
    saveContent,
    newScript: () => void newScriptHandler(),
    newFolder: () => void newFolderHandler(),
    importScript: () => void importHandler(),
  });

  useEffect(() => {
    if (!settings) return;
    applyAccent(settings.themeAccent);
  }, [settings]);

  const onEditorReady = useCallback(
    (ed: Editor) => {
      if (!activeTab) return;
      editorsByTab.current.set(activeTab.id, ed);
      setEditor(ed);
    },
    [activeTab?.id],
  );

  const onContentChange = useCallback(
    (content: unknown) => {
      if (!activeTab) return;
      updateContent(activeTab.id, content);
      scheduleContent(activeTab.id, content);
    },
    [activeTab?.id, scheduleContent, updateContent],
  );

  const onOverlayChange = useCallback(
    (overlay: OverlayDoc | null) => {
      if (!activeTab) return;
      updateOverlay(activeTab.id, overlay);
      scheduleOverlay(activeTab.id, overlay);
    },
    [activeTab?.id, scheduleOverlay, updateOverlay],
  );

  const fontFamily = useMemo(() => {
    if (!settings) return undefined;
    return findFontFamilyByValue(settings.defaultFont);
  }, [settings]);

  const sidebarVisible = !focusMode && (settings?.showSidebar ?? true);

  return {
    editor,
    activeTab,
    settings,
    fontFamily,
    sidebarVisible,
    dragActive,

    focusMode,
    penMode,
    setPenMode,
    findMode,
    setFindMode,
    grammarOpen,
    setGrammarOpen,
    translateOpen,
    setTranslateOpen,
    imageSearchOpen,
    imageSearchSeed,
    setImageSearchOpen,
    settingsOpen,
    setSettingsOpen,
    shortcutsOpen,
    setShortcutsOpen,
    commandOpen,
    setCommandOpen,
    switcherOpen,
    setSwitcherOpen,

    onEditorReady,
    onContentChange,
    onOverlayChange,
  };
}
