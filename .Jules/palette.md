## 2024-05-27 - Custom Switch/Toggle Accessibility
**Learning:** Found a custom `Toggle` component built from scratch without basic accessibility attributes (`role="switch"`, `aria-checked`). Also discovered that description text was not associated or clickable, reducing the interactive hit area significantly.
**Action:** When auditing custom interactive controls, always ensure `role` and `aria-` state attributes are present, implement keyboard focus rings (`focus-visible`), and map adjacent labels/descriptions to trigger the interaction to expand the clickable hit area.
