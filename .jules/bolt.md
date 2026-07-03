## 2025-03-01 - Zustand useShallow Arrays
**Learning:** In Zustand stores, avoid selecting entire arrays (e.g., `s.tabs`) if the component only needs a single item or a derived boolean condition. Instead, derive the specific value directly within the selector to prevent unnecessary component re-renders when unrelated items in the array change.
**Action:** When working with Zustand and arrays, select precisely the needed subset or primitive using `useStore(s => derivedValue)`.
