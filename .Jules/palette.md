## 2026-05-19 - Keyboard Accessibility for Custom Controls
**Learning:** Many custom interactive elements (color swatches, size pickers, drawing toolbars) visually look like buttons but lack standard keyboard focus states (`focus-visible`).
**Action:** Always add standard `focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none` classes to custom interactive controls, especially those using native `<button>` or `<input>` elements inside custom containers.
