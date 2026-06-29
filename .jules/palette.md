## 2024-05-18 - Settings Modal Keyboard Accessibility
**Learning:** Found multiple buttons in SettingsModal missing focus indicators, which breaks keyboard accessibility. This app relies heavily on `focus-visible:ring-2 focus-visible:ring-accent/50 outline-none` to denote keyboard focus across components.
**Action:** Always add standard focus classes to `<button>` elements that don't inherit them from wrapper UI components like `<Button>`.
