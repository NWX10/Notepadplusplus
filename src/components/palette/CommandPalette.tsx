import { type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { useCommandPalette } from "./useCommandPalette";
import { CommandPaletteItem } from "./CommandPaletteItem";

export interface PaletteItem {
  id: string;
  label: string;
  description?: string;
  shortcut?: string;
  icon?: ReactNode;
  group?: string;
  keywords?: string;
  perform(): void | Promise<void>;
}

interface CommandPaletteProps {
  open: boolean;
  onClose(): void;
  items: PaletteItem[];
  placeholder?: string;
  emptyMessage?: string;
  width?: number;
}

export function CommandPalette({
  open,
  onClose,
  items,
  placeholder = "Type a command…",
  emptyMessage = "No matches.",
  width = 580,
}: CommandPaletteProps) {
  const {
    query,
    setQuery,
    active,
    setActive,
    inputRef,
    listRef,
    filtered,
    grouped,
    onKey,
    runItem,
  } = useCommandPalette(open, onClose, items);

  let runningIndex = 0;
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="fixed inset-0 z-[55] bg-bg-deep/65 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial={{ opacity: 0, y: -16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                style={{ width, x: "-50%" }}
                className={cn(
                  "fixed left-1/2 top-[18vh] z-[60]",
                  "glass rounded-2xl shadow-soft p-0 max-w-[92vw] flex flex-col overflow-hidden",
                )}
              >
                <Dialog.Title className="sr-only">Command palette</Dialog.Title>
                <div className="flex items-center gap-2 px-3.5 py-3 border-b border-border">
                  <Search size={15} className="text-text-dim" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    onKeyDown={onKey}
                    placeholder={placeholder}
                    className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-mute"
                  />
                  <kbd className="text-[10px] text-text-mute border border-border rounded px-1.5 py-0.5">
                    Esc
                  </kbd>
                </div>
                <div
                  ref={listRef}
                  className="max-h-[55vh] overflow-y-auto py-1"
                >
                  {filtered.length === 0 && (
                    <div className="px-4 py-10 text-center text-sm text-text-mute">
                      {emptyMessage}
                    </div>
                  )}
                  {grouped.map(([group, list]) => (
                    <div key={group}>
                      <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wider text-text-mute font-semibold">
                        {group}
                      </div>
                      {list.map((item) => {
                        const idx = runningIndex++;
                        const isActive = idx === active;
                        return (
                          <CommandPaletteItem
                            key={item.id}
                            item={item}
                            idx={idx}
                            isActive={isActive}
                            setActive={setActive}
                            onClose={onClose}
                            runItem={runItem}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="px-3 py-2 border-t border-border flex items-center gap-3 text-[10px] text-text-mute">
                  <span className="flex items-center gap-1">
                    <kbd className="border border-border rounded px-1">↑</kbd>
                    <kbd className="border border-border rounded px-1">↓</kbd>
                    navigate
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="border border-border rounded px-1">
                      Enter
                    </kbd>
                    select
                  </span>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
