## 2024-05-17 - Accessible Side Panel Controls
**Learning:** Icon-only utility buttons within slide-out panels (like grammar or translate tools) often lack proper accessible names and explicit keyboard focus indicators, breaking navigation for keyboard and screen reader users.
**Action:** When adding icon-only controls to tool panels or overlays, always include an `aria-label` attribute and visible focus ring classes (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50`).
