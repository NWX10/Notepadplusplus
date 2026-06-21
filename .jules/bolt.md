## 2025-02-23 - Optimizing Global Active IDs in Lists
**Learning:** When building a list where items are tracked by a global `activeId` in a Zustand store, subscribing inside each item via `useStore((s) => s.activeId)` causes *all* list items to re-render whenever the active selection changes.
**Action:** Subscribing to a derived boolean `useStore((s) => s.activeId === id)` ensures that only the two components whose state actually changes (the newly activated item and the previously activated item) re-render.
