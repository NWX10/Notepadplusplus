## 2024-05-18 - [Optimize TabBar re-renders with shallow Zustand selectors]
**Learning:** In Zustand stores, selecting full reactive arrays (like `s.tabs`) causes components to re-render whenever *any* item within the array is updated. This becomes problematic for frequently updated stores like `useTabsStore`. The provided memory suggests deriving and selecting only primitive array values like `s.tabs.map(t => t.id)` with `useShallow` to fix excessive parent component re-renders.
**Action:** Use `useShallow` combined with primitive mapping in `useTabsStore` for parent lists, extracting item rendering logic into dedicated child components that selectively query single states directly via id (`s.tabs.find(t => t.id === id)`). Apply `useRef` caching during `AnimatePresence` unmounts to prevent crashes.

## 2024-05-18 - [Optimize Sidebar tabs dependency]
**Learning:** Passing `tabs` full array directly from `useTabsStore` into callback dependencies triggers continuous and unneeded child re-renders.
**Action:** Used `tabIds` using `useShallow` and primitive mapping (`s.tabs.map(t => t.id)`) and applied primitive filtering like `.includes(id)` instead of array iteration `.some(t => t.id === id)`.

## 2024-05-18 - [Optimize AppCommandPalette tabs dependency]
**Learning:** `AppCommandPalette` read the full `s.tabs` and `s.activeId` just to calculate `activeTab`. This triggered re-renders across the AppCommandPalette any time any background tab was dirtied or changed.
**Action:** Inlined the derivation `useTabsStore(s => s.tabs.find(t => t.id === s.activeId))` so that `AppCommandPalette` only re-renders when the actual `activeTab` changes.
