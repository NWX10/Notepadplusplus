## 2024-05-19 - React.memo on complex shared layout components
**Learning:** In a layout architecture where central pieces like toolbars and context menus read heavily from global state and specific context objects (like the tiptap editor instance), these components can suffer from severe, silent over-rendering during updates to parent components or unassociated global states. In large components, these unnecessary re-evaluations compound into significant input latency or frame drops, even when visual output is unchanged.
**Action:** Always wrap heavy layout-level functional components (e.g., `Toolbar`, `EditorContextMenu`) in `React.memo()` if they are placed inside a parent component that undergoes frequent re-renders due to global state changes or complex routing.
## 2024-04-22 - Chunking Parallel IO Operations
**Learning:** Using an unbounded `Promise.all` for file system operations can potentially trigger an OS `EMFILE` (too many open files) error if the user has thousands of files.
**Action:** Always chunk file system operations (e.g., using a `chunkSize` of 100) when iterating over a large array to prevent `EMFILE` errors.
## 2025-02-28 - Fast Language Detection
**Learning:** Avoid regex matching inside loops for fast character verification.
**Action:** Use `charCodeAt(i)` to do integer checks directly for text verification, which improves performance drastically.
