## 2026-06-22 - Toggle component improvements
**Learning:** Found that custom switch toggles frequently lack proper ARIA semantics and visible focus states. Tying the switch state to descriptive text also increases the hit area, improving accessibility.
**Action:** Always add `role="switch"`, `aria-checked`, visible keyboard focus classes (`focus-visible:ring-*`), and clickable labels/descriptions to custom toggle components.
