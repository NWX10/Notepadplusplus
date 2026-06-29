
## 2024-05-18 - Zustand with AnimatePresence
**Learning:** Combining Zustand's per-item subscriptions (`useTabsStore(s => s.tabs.find(t => t.id === id))`) with Framer Motion's `AnimatePresence` crashes or fails during exit animations because the item is removed from the store before the animation completes.
**Action:** Use a `useRef` and `useEffect` to cache the last known valid state (`const displayTab = t ?? tRef.current`) inside the child component so it can render correctly while exiting.
