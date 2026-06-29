import { useTabsStore } from "@/store/tabs";
import { useShallow } from "zustand/react/shallow";
import { useEffect, useRef } from "react";
import type { TabState } from "@/store/tabs";
import { AnimatePresence, motion } from "framer-motion";
import { X, FileType2, FileText } from "lucide-react";
import { cn } from "@/lib/cn";

// ⚡ Bolt Optimization: Extracted TabItem to prevent TabBar re-renders
// Subscribes only to its own tab state and active boolean instead of the entire array/activeId.
// Uses a ref to preserve tab state during Framer Motion's AnimatePresence exit animations.
function TabItem({ id }: { id: string }) {
  const t = useTabsStore((s) => s.tabs.find((tab) => tab.id === id));
  const active = useTabsStore((s) => s.activeId === id);
  const setActive = useTabsStore((s) => s.setActive);
  const close = useTabsStore((s) => s.close);

  const tRef = useRef<TabState | undefined>(t);
  useEffect(() => {
    if (t) tRef.current = t;
  }, [t]);

  const displayTab = t ?? tRef.current;
  if (!displayTab) return null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8, width: 0 }}
      animate={{ opacity: 1, y: 0, width: "auto" }}
      exit={{ opacity: 0, y: 6, width: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
      className={cn(
        "group relative flex items-center gap-2 px-3 py-1.5 rounded-t-lg cursor-pointer",
        "min-w-[120px] max-w-[220px] flex-shrink-0",
        "border-t border-l border-r border-border",
        active
          ? "bg-surface text-text border-b-transparent"
          : "bg-bg text-text-dim hover:text-text hover:bg-surface-2/60 border-transparent",
      )}
      onClick={() => setActive(id)}
    >
      {active && (
        <motion.span
          layoutId="tab-indicator"
          className="absolute left-2 right-2 top-0 h-[2px] bg-accent rounded-full"
        />
      )}
      {displayTab.meta.kind === "pdf" ? (
        <FileType2
          size={11}
          className={cn(
            "flex-shrink-0",
            active ? "text-accent" : "text-orange-300/80",
          )}
        />
      ) : (
        <FileText
          size={11}
          className={cn(
            "flex-shrink-0",
            active ? "text-accent/80" : "text-text-mute",
          )}
        />
      )}
      <span className="truncate text-xs flex-1 select-none">
        {displayTab.meta.title || "Untitled"}
        {displayTab.dirty && <span className="ml-1 text-warn">•</span>}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          close(id);
        }}
        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-surface-3 hover:text-text"
        aria-label={`Close ${displayTab.meta.title}`}
      >
        <X size={11} />
      </button>
    </motion.div>
  );
}

export function TabBar() {
  // ⚡ Bolt Optimization: Use shallow equality on an array of IDs to prevent re-renders
  // when inner tab properties (like 'dirty' or 'meta') change.
  const tabIds = useTabsStore(useShallow((s) => s.tabs.map((t) => t.id)));

  if (tabIds.length === 0) return null;

  return (
    <div className="flex items-end gap-0.5 px-2 pt-1.5 bg-bg border-b border-border overflow-x-auto">
      <AnimatePresence initial={false}>
        {tabIds.map((id) => (
          <TabItem key={id} id={id} />
        ))}
      </AnimatePresence>
    </div>
  );
}
