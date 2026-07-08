## 2025-02-28 - Focus States and ARIA labels on Panels
**Learning:** Icon-only close and swap buttons in sliding panels were missing clear keyboard focus states and screen-reader accessible names, which impacts accessibility.
**Action:** When adding icon-only buttons to utility panels or modals, ensure they have `aria-label` attributes describing their action, and apply Tailwind focus styles (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50`) to support keyboard navigation.
