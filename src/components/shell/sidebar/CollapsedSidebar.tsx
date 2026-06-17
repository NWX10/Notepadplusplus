import {
  ChevronsRight,
  FilePlus,
  FolderOpen,
  FolderPlus,
  Keyboard,
  Pin,
  Settings,
  Sparkles,
  Upload,
} from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/cn";
import type { SidebarScriptItem } from "./types";

interface Props {
  pinnedRail: SidebarScriptItem[];
  activeId: string | null;
  onExpand(): void;
  onNewScript(): void;
  onImportPdf(): void;
  onNewFolder(): void;
  onCommandPalette(): void;
  onShortcuts(): void;
  onSettings(): void;
  onRevealLibrary(): void;
  onOpen(id: string): void;
}

export function CollapsedSidebar({
  pinnedRail,
  activeId,
  onExpand,
  onNewScript,
  onImportPdf,
  onNewFolder,
  onCommandPalette,
  onShortcuts,
  onSettings,
  onRevealLibrary,
  onOpen,
}: Props): JSX.Element {
  return (
    <aside className="w-12 flex-shrink-0 flex flex-col bg-bg border-r border-border h-full">
      <div className="flex flex-col items-center pt-2 pb-1 gap-0.5">
        <Tooltip label="Expand sidebar" side="right">
          <button
            onClick={onExpand}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Expand sidebar"
          >
            <ChevronsRight size={14} />
          </button>
        </Tooltip>
        <Tooltip label="New script" shortcut="Ctrl+N" side="right">
          <button
            onClick={onNewScript}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="New script"
          >
            <FilePlus size={14} />
          </button>
        </Tooltip>
        <Tooltip label="Import PDF" side="right">
          <button
            onClick={onImportPdf}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Import PDF"
          >
            <Upload size={14} />
          </button>
        </Tooltip>
        <Tooltip label="New folder" side="right">
          <button
            onClick={onNewFolder}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="New folder"
          >
            <FolderPlus size={14} />
          </button>
        </Tooltip>
        <Tooltip label="Command palette" shortcut="Ctrl+K" side="right">
          <button
            onClick={onCommandPalette}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Command palette"
          >
            <Sparkles size={14} />
          </button>
        </Tooltip>
      </div>
      {pinnedRail.length > 0 && (
        <>
          <div className="h-px bg-border mx-2 my-1" />
          <div className="flex-1 overflow-y-auto py-1 flex flex-col items-center gap-0.5">
            {pinnedRail.map((s) => {
              const isActive = s.id === activeId;
              return (
                <Tooltip key={s.id} label={s.title || "Untitled"} side="right">
                  <button
                    onClick={() => onOpen(s.id)}
                    className={cn(
                      "p-1.5 rounded transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none",
                      isActive
                        ? "bg-accent/15 text-accent"
                        : "text-text-dim hover:bg-surface-2 hover:text-text",
                    )}
                    aria-label={`Open ${s.title || "Untitled"}`}
                  >
                    <Pin size={13} />
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </>
      )}
      {pinnedRail.length === 0 && <div className="flex-1" />}
      <div className="border-t border-border py-2 flex flex-col items-center gap-1">
        <Tooltip label="Open library folder" side="right">
          <button
            onClick={onRevealLibrary}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Open library folder"
          >
            <FolderOpen size={13} />
          </button>
        </Tooltip>
        <Tooltip label="Keyboard shortcuts" shortcut="Ctrl+/" side="right">
          <button
            onClick={onShortcuts}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Keyboard shortcuts"
          >
            <Keyboard size={13} />
          </button>
        </Tooltip>
        <Tooltip label="Settings" shortcut="Ctrl+," side="right">
          <button
            onClick={onSettings}
            className="p-1.5 rounded hover:bg-surface-2 text-text-dim hover:text-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
            aria-label="Settings"
          >
            <Settings size={13} />
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}
