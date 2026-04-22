import { cn } from "@/lib/cn";
import type { PaletteItem } from "./CommandPalette";

interface CommandPaletteItemProps {
  item: PaletteItem;
  idx: number;
  isActive: boolean;
  setActive: (idx: number) => void;
  onClose: () => void;
  runItem: (item: PaletteItem) => void;
}

export function CommandPaletteItem({
  item,
  idx,
  isActive,
  setActive,
  onClose,
  runItem,
}: CommandPaletteItemProps) {
  return (
    <button
      data-idx={idx}
      onMouseEnter={() => setActive(idx)}
      onClick={() => {
        onClose();
        runItem(item);
      }}
      className={cn(
        "w-full px-3 py-2 flex items-center gap-3 text-left",
        isActive ? "bg-surface-3" : "hover:bg-surface-2",
      )}
    >
      <div
        className={cn(
          "h-7 w-7 rounded-md flex items-center justify-center flex-shrink-0",
          isActive ? "bg-accent/20 text-accent" : "bg-surface-2 text-text-dim",
        )}
      >
        {item.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm text-text truncate">{item.label}</div>
        {item.description && (
          <div className="text-[11px] text-text-mute truncate">
            {item.description}
          </div>
        )}
      </div>
      {item.shortcut && (
        <kbd className="text-[10px] text-text-mute border border-border rounded px-1.5 py-0.5">
          {item.shortcut}
        </kbd>
      )}
    </button>
  );
}
