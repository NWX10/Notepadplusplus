## 2025-06-26 - Optimized rendering in Sidebar with useShallow
**Learning:** In Zustand stores, selecting whole arrays when only array item IDs are needed causes components like `Sidebar` to re-render unnecessarily whenever any tab property (like `dirty` or `content`) changes.
**Action:** Instead of `useTabsStore(s => s.tabs)`, use `useTabsStore(useShallow(s => s.tabs.map(t => t.id)))` to only trigger re-renders when the actual set of tab IDs changes. Used `useTabsStore.getState().tabs` for non-reactive reads inside callbacks to avoid stale closures and eliminate the dependency.
