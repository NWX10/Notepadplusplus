## 2024-06-09 - Color Swatch Accessibility
**Learning:** Visually-styled `button` elements used for color picking (like swatches) are completely invisible to screen readers without an `aria-label`, and often lack focus rings making keyboard navigation impossible.
**Action:** Always add descriptive `aria-label` attributes (e.g., "Select color #HEX") and standard focus states (`focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none`) to pure-visual interactive elements.
