## 2024-06-26 - Accessible Toggles
**Learning:** The custom toggle component lacked proper ARIA roles and keyboard focus states, making it inaccessible to screen readers and difficult to use for keyboard navigators.
**Action:** When building custom interactive controls like toggles, always ensure they have `role="switch"`, `aria-checked`, visible keyboard focus states (like `focus-visible:ring-2`), and a clickable descriptive label to expand the hit area.
