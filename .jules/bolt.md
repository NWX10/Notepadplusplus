## 2024-06-25 - React Component Re-rendering Optimization
**Learning:** Selecting a full array object like `s.tabs` from Zustand (`useTabsStore`) in a parent component causes the component to re-render whenever ANY property of ANY tab in the array changes, even if the parent only needs the `id` to map over child components.
**Action:** Extract child components and use Zustand's `useShallow` to map arrays to primitive IDs (e.g. `useTabsStore(useShallow(s => s.tabs.map(t => t.id)))`). Then pass the `id` to the child component which can subscribe individually to its specific tab object.
