## 2026-06-13 - Expand Custom Toggle Hit Area and Accessibility
**Learning:** Custom UI toggles built with `<button>` often miss screen-reader attributes (`role="switch"`, `aria-checked`) and omit visible focus states, while associated description text fails to expand the clickable hit area, reducing usability.
**Action:** Always add `role="switch"`, `aria-checked`, `aria-label`, keyboard focus rings, and attach `onClick` handlers with `cursor-pointer` to adjacent descriptive text.
