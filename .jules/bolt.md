
## 2023-10-27 - Sidebar Re-render Optimization
**Learning:** Extracting an entire array of complex objects from a Zustand store (`useTabsStore(s => s.tabs)`) in a React component causes the component to re-render whenever ANY property on ANY object in that array changes. In `Sidebar.tsx`, `tabs` was extracted just to check if a tab was open (by ID), meaning the Sidebar re-rendered on every single keystroke because keystrokes update the `content` property of the active tab.
**Action:** Use `useShallow` from `zustand/react/shallow` to derive and select only the required scalar values (`const tabIds = useTabsStore(useShallow(s => s.tabs.map(t => t.id)))`). This prevents massive UI components from re-rendering due to unrelated state changes.
