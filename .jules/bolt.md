## 2024-03-24 - Zustand Shallow Arrays Bug
**Learning:** When using Zustand's `useShallow` with an array of objects derived via map (e.g. `useShallow(s => s.tabs.map(t => ({ id: t.id })))`), it still causes components to re-render because `useShallow` performs a shallow equality check which fails for newly created object references.
**Action:** Always map strictly to primitives with `useShallow` (e.g., `useShallow(s => s.tabs.map(t => t.id))`) to ensure proper memoization of scalar values.

## 2024-03-24 - Framer Motion Exit Animations with Store State
**Learning:** When combining Zustand item subscriptions (like `s.tabs.find(t => t.id === id)`) with Framer Motion's `AnimatePresence`, the component will receive `undefined` from the store during the exit animation because the item was removed, causing a crash or layout shift.
**Action:** Use a `useRef` to cache the last known valid state (`const displayTab = t ?? tRef.current`) to render the component correctly while animating out.
