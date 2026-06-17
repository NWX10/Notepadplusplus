import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronsLeft,
  FolderPlus,
  FilePlus,
  FolderOpen,
  Keyboard,
  Pin,
  Search,
  Settings,
  Sparkles,
  Upload,
} from "lucide-react";
import type { Editor } from "@tiptap/react";
import { useLibraryStore } from "@/store/library";
import { useTabsStore } from "@/store/tabs";
import { useEditorPanels } from "@/store/editor";
import { useSettingsStore } from "@/store/settings";
import { ipc } from "@/lib/ipc";
import { Tooltip } from "@/components/ui/Tooltip";
import { confirm } from "@/store/confirm";
import { toast } from "@/store/toasts";
import { editorToFormat } from "@/lib/export";
import { CollapsedSidebar } from "./sidebar/CollapsedSidebar";
import { FolderNodeItem } from "./sidebar/FolderNodeItem";
import { NewDocumentMenu } from "./sidebar/NewDocumentMenu";
import { ScriptItem } from "./sidebar/ScriptItem";
import {
  buildTree,
  type FolderNode,
  type SidebarScriptItem,
} from "./sidebar/types";

const EMPTY_PINNED: string[] = [];

interface SidebarProps {
  activeEditor: Editor | null;
}

export function Sidebar({ activeEditor }: SidebarProps): JSX.Element {
  const scripts = useLibraryStore((s) => s.scripts);
  const folders = useLibraryStore((s) => s.folders);
  const load = useLibraryStore((s) => s.load);
  const createScript = useLibraryStore((s) => s.createScript);
  const createFolder = useLibraryStore((s) => s.createFolder);
  const renameScript = useLibraryStore((s) => s.renameScript);
  const deleteScript = useLibraryStore((s) => s.deleteScript);
  const renameFolder = useLibraryStore((s) => s.renameFolder);
  const deleteFolder = useLibraryStore((s) => s.deleteFolder);
  const open = useTabsStore((s) => s.open);
  const closeTab = useTabsStore((s) => s.close);
  const setTabMeta = useTabsStore((s) => s.setMeta);
  const activeId = useTabsStore((s) => s.activeId);
  const tabs = useTabsStore((s) => s.tabs);
  const setSettingsOpen = useEditorPanels((s) => s.setSettingsOpen);
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen);
  const setShortcutsOpen = useEditorPanels((s) => s.setShortcutsOpen);
  const pinnedIds =
    useSettingsStore((s) => s.settings?.pinnedIds) ?? EMPTY_PINNED;
  const togglePinned = useSettingsStore((s) => s.togglePinned);
  const sidebarCollapsed =
    useSettingsStore((s) => s.settings?.sidebarCollapsed) ?? false;
  const updateSettings = useSettingsStore((s) => s.update);
  const toggleSidebarCollapsed = useCallback((): void => {
    void updateSettings({ sidebarCollapsed: !sidebarCollapsed });
  }, [sidebarCollapsed, updateSettings]);

  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    function onFocusFolder(e: Event): void {
      const detail = (e as CustomEvent<{ id: string; name?: string }>).detail;
      if (!detail?.id) return;
      setCollapsed((c) => ({ ...c, [detail.id]: false }));
      setRenaming(detail.id);
      setRenameValue(detail.name ?? "New Folder");
    }
    window.addEventListener("app:focusFolder", onFocusFolder as EventListener);
    return () =>
      window.removeEventListener(
        "app:focusFolder",
        onFocusFolder as EventListener,
      );
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { folders, scripts };
    return {
      folders,
      scripts: scripts.filter((s) => s.title.toLowerCase().includes(q)),
    };
  }, [query, folders, scripts]);

  const pinnedScripts = useMemo(
    () => filtered.scripts.filter((s) => pinnedIds.includes(s.id)),
    [filtered.scripts, pinnedIds],
  );

  const tree = useMemo(
    () => buildTree(filtered.folders, filtered.scripts),
    [filtered],
  );

  const handleNewScript = useCallback(
    async (folderId: string | null) => {
      const meta = await createScript({ folderId });
      await open(meta.id);
      setRenaming(meta.id);
      setRenameValue(meta.title);
    },
    [createScript, open],
  );

  const handleNewFolder = useCallback(async () => {
    const meta = await createFolder({ name: "New Folder" });
    setRenaming(meta.id);
    setRenameValue(meta.name);
  }, [createFolder]);

  const handleImportPdf = useCallback(async () => {
    try {
      const meta = await ipc.pdf.importFromDisk({ folderId: null });
      if (!meta) return;
      await load();
      await open(meta.id);
      toast.success("PDF imported", meta.title);
    } catch (err) {
      toast.error("Could not open PDF", (err as Error).message);
    }
  }, [load, open]);

  const handleNewPdf = useCallback(async () => {
    try {
      const meta = await ipc.pdf.createBlank({
        title: "New PDF",
        folderId: null,
      });
      await load();
      await open(meta.id);
      setRenaming(meta.id);
      setRenameValue(meta.title);
    } catch (err) {
      toast.error("Could not create PDF", (err as Error).message);
    }
  }, [load, open]);

  const commitRename = useCallback(
    async (id: string, isFolder: boolean) => {
      const value = renameValue.trim();
      setRenaming(null);
      if (!value) return;
      if (isFolder) {
        await renameFolder(id, value);
      } else {
        const meta = await renameScript(id, value);
        if (tabs.some((t) => t.id === id)) {
          setTabMeta(id, meta);
        }
      }
    },
    [renameValue, renameFolder, renameScript, setTabMeta, tabs],
  );

  async function askDeleteScript(s: {
    id: string;
    title: string;
  }): Promise<void> {
    const ok = await confirm({
      title: `Delete "${s.title || "Untitled"}"?`,
      description:
        "This will permanently delete the script, its sketches, and any pasted images. This cannot be undone.",
      tone: "danger",
      confirmLabel: "Delete forever",
    });
    if (!ok) return;
    closeTab(s.id);
    await deleteScript(s.id);
    toast.info("Script deleted");
  }

  async function askDeleteFolder(f: {
    id: string;
    name: string;
  }): Promise<void> {
    const ok = await confirm({
      title: `Delete folder "${f.name}"?`,
      description:
        "Scripts inside the folder will move to the top level. This cannot be undone.",
      tone: "danger",
      confirmLabel: "Delete folder",
    });
    if (!ok) return;
    await deleteFolder(f.id);
    toast.info("Folder deleted");
  }

  async function exportScript(
    id: string,
    title: string,
    format: "md" | "txt" | "html",
  ): Promise<void> {
    if (id !== activeId || !activeEditor) {
      toast.warn(
        "Open the script first",
        "Click it in the sidebar to load, then export.",
      );
      return;
    }
    const text = editorToFormat(activeEditor, format, title);
    const r = await ipc.files.exportScript({
      id,
      format,
      contents: text,
      defaultName: title || "script",
    });
    if (r) toast.success(`Exported as ${format.toUpperCase()}`, r.savedTo);
  }

  async function exportPdfFlattened(s: {
    id: string;
    title: string;
  }): Promise<void> {
    try {
      const r = await ipc.pdf.exportFlattened({
        id: s.id,
        defaultName: s.title,
      });
      if (r) toast.success("Exported PDF", r.savedTo);
    } catch (err) {
      toast.error("Export failed", (err as Error).message);
    }
  }

  function renderScriptItem(
    s: SidebarScriptItem,
    depth: number,
    pinnedSection = false,
  ): JSX.Element {
    const isRenaming = renaming === s.id;
    const isOpen = tabs.some((t) => t.id === s.id);
    const isActive = s.id === activeId;
    const isPinned = pinnedIds.includes(s.id);
    return (
      <ScriptItem
        key={s.id + (pinnedSection ? "-p" : "")}
        s={s}
        depth={depth}
        pinnedSection={pinnedSection}
        isOpen={isOpen}
        isActive={isActive}
        isPinned={isPinned}
        isRenaming={isRenaming}
        renameValue={renameValue}
        setRenameValue={setRenameValue}
        onCommitRename={() => void commitRename(s.id, false)}
        onCancelRename={() => setRenaming(null)}
        onStartRename={() => {
          setRenaming(s.id);
          setRenameValue(s.title);
        }}
        onOpen={() => void open(s.id)}
        onTogglePin={() => togglePinned(s.id)}
        onAskDelete={() => void askDeleteScript(s)}
        onExport={(fmt) => void exportScript(s.id, s.title, fmt)}
        onExportPdfFlattened={() => void exportPdfFlattened(s)}
      />
    );
  }

  function renderFolderNode(node: FolderNode, depth: number): JSX.Element {
    const isCollapsed = !!collapsed[node.folder.id];
    const isRenaming = renaming === node.folder.id;
    return (
      <FolderNodeItem
        key={node.folder.id}
        node={node}
        depth={depth}
        isCollapsed={isCollapsed}
        isRenaming={isRenaming}
        renameValue={renameValue}
        setRenameValue={setRenameValue}
        onCommitRename={() => void commitRename(node.folder.id, true)}
        onCancelRename={() => setRenaming(null)}
        onToggleCollapsed={() =>
          setCollapsed((c) => ({ ...c, [node.folder.id]: !isCollapsed }))
        }
        onStartRename={() => {
          setRenaming(node.folder.id);
          setRenameValue(node.folder.name);
        }}
        onNewScript={() => void handleNewScript(node.folder.id)}
        onAskDelete={() => void askDeleteFolder(node.folder)}
      >
        {node.scripts.map((s) => renderScriptItem(s, depth + 1))}
        {node.children.map((c) => renderFolderNode(c, depth + 1))}
      </FolderNodeItem>
    );
  }

  if (sidebarCollapsed) {
    const railScripts = filtered.scripts
      .filter((s) => pinnedIds.includes(s.id))
      .slice(0, 12);
    return (
      <CollapsedSidebar
        pinnedRail={railScripts}
        activeId={activeId}
        onExpand={toggleSidebarCollapsed}
        onNewScript={() => void handleNewScript(null)}
        onImportPdf={() => void handleImportPdf()}
        onNewFolder={() => void handleNewFolder()}
        onCommandPalette={() => setCommandOpen(true)}
        onShortcuts={() => setShortcutsOpen(true)}
        onSettings={() => setSettingsOpen(true)}
        onRevealLibrary={() => void ipc.library.revealLibrary()}
        onOpen={(id) => void open(id)}
      />
    );
  }

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col bg-bg border-r border-border h-full">
      <div className="px-3 pt-3 pb-2 flex items-center gap-2">
        <span className="text-[11px] uppercase tracking-wider text-text-mute font-semibold flex-1">
          Library
        </span>
        <Tooltip label="Collapse sidebar">
          <button
            onClick={toggleSidebarCollapsed}
            className="p-1 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Collapse sidebar"
          >
            <ChevronsLeft size={14} />
          </button>
        </Tooltip>
        <Tooltip label="Command palette" shortcut="Ctrl+K">
          <button
            onClick={() => setCommandOpen(true)}
            className="p-1 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Command palette"
          >
            <Sparkles size={14} />
          </button>
        </Tooltip>
        <Tooltip label="Import PDF">
          <button
            onClick={() => void handleImportPdf()}
            className="p-1 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Import PDF"
          >
            <Upload size={14} />
          </button>
        </Tooltip>
        <Tooltip label="New folder">
          <button
            onClick={() => void handleNewFolder()}
            className="p-1 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="New folder"
          >
            <FolderPlus size={14} />
          </button>
        </Tooltip>
        <NewDocumentMenu
          onNewScript={() => void handleNewScript(null)}
          onNewPdf={() => void handleNewPdf()}
          onImportPdf={() => void handleImportPdf()}
        />
      </div>
      <div className="px-3 pb-2">
        <div className="relative">
          <Search
            size={12}
            className="absolute left-2 top-1/2 -translate-y-1/2 text-text-mute"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scripts…"
            className="w-full bg-surface-2 border border-border rounded-md pl-7 pr-2 py-1.5 text-xs outline-none focus:border-accent/50 placeholder:text-text-mute"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-1.5 pb-2">
        {pinnedScripts.length > 0 && (
          <>
            <div className="flex items-center gap-1.5 px-2 pt-1 pb-1 text-[10px] uppercase tracking-wider text-accent font-semibold">
              <Pin size={10} /> Pinned
            </div>
            {pinnedScripts.map((s) => renderScriptItem(s, 0, true))}
            <div className="h-2" />
          </>
        )}
        {tree.roots.map((n) => renderFolderNode(n, 0))}
        {tree.orphans.length > 0 && tree.roots.length > 0 && (
          <div className="px-2 pt-3 pb-1 text-[10px] uppercase tracking-wider text-text-mute">
            All scripts
          </div>
        )}
        {tree.orphans
          .filter((s) => !pinnedIds.includes(s.id))
          .map((s) => renderScriptItem(s, 0))}
        {scripts.length === 0 && folders.length === 0 && (
          <div className="text-center text-text-mute text-xs py-12 px-4 leading-relaxed">
            <FilePlus size={20} className="inline mb-2 opacity-50" />
            <div>No scripts yet.</div>
            <div className="mt-1 text-text-mute/80">
              Click the <FilePlus size={11} className="inline -mt-0.5" /> above
              to create one.
            </div>
          </div>
        )}
        {scripts.length > 0 && filtered.scripts.length === 0 && (
          <div className="text-center text-text-mute text-xs py-8 px-4">
            No matches for "{query}"
          </div>
        )}
      </div>
      <div className="border-t border-border px-3 py-2 flex items-center gap-3 text-[11px]">
        <Tooltip label="Reveal library folder in file explorer">
          <button
            onClick={() => void ipc.library.revealLibrary()}
            className="flex items-center gap-1.5 text-text-dim hover:text-accent transition-colors rounded outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Open library folder"
          >
            <FolderOpen size={12} />
          </button>
        </Tooltip>
        <Tooltip label="Show keyboard shortcuts" shortcut="Ctrl+/">
          <button
            onClick={() => setShortcutsOpen(true)}
            className="flex items-center gap-1.5 text-text-dim hover:text-accent transition-colors rounded outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Keyboard shortcuts"
          >
            <Keyboard size={12} />
          </button>
        </Tooltip>
        <Tooltip label="Open settings" shortcut="Ctrl+,">
          <button
            onClick={() => setSettingsOpen(true)}
            className="ml-auto flex items-center gap-1.5 text-text-dim hover:text-accent transition-colors rounded outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Open settings"
          >
            <Settings size={12} /> Settings
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}
