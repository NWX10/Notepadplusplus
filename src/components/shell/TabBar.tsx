import { useTabsStore } from "@/store/tabs";
import { useShallow } from "zustand/react/shallow";
import { AnimatePresence } from "framer-motion";
import { TabBarItem } from "./TabBarItem";

export function TabBar() {
  const tabIds = useTabsStore(useShallow((s) => s.tabs.map((t) => t.id)));
  const activeId = useTabsStore((s) => s.activeId);

  if (tabIds.length === 0) return null;

  return (
    <div className="flex items-end gap-0.5 px-2 pt-1.5 bg-bg border-b border-border overflow-x-auto">
      <AnimatePresence initial={false}>
        {tabIds.map((id) => (
          <TabBarItem key={id} tabId={id} active={id === activeId} />
        ))}
      </AnimatePresence>
    </div>
  );
}
