## 2024-07-02 - Custom Toggle Accessibility
**Learning:** Custom interactive controls (like toggle switches) lack semantic meaning and keyboard focus indicators by default, making them inaccessible to screen readers and keyboard users.
**Action:** Always add semantic ARIA attributes (`role="switch"`, `aria-checked`) and visible keyboard focus states (`focus-visible:ring`) when building custom interactive components.
