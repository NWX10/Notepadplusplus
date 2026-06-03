## 2024-06-03 - Prevent re-renders on keystrokes in Sidebar
**Learning:** In Zustand stores where items update frequently (e.g., keystrokes modifying `tabs[0].content` via `updateContent`), extracting the entire `s.tabs` array in parent components like `Sidebar` causes unnecessary re-renders on every keystroke. This causes severe typing latency.
**Action:** Use `useShallow((s) => s.tabs.map(t => t.id))` to extract only a primitive array of IDs. Inside `useCallback` hooks, do not use reactive arrays; instead, read from the store directly via `useTabsStore.getState().tabs`.
