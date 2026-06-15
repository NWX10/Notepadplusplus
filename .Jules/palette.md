## 2026-06-15 - Add Confirmation to Destructive Drawing Action
**Learning:** The 'Clear all strokes' action in the pen mode was instantaneous and unrecoverable beyond the active session (or could cause accidental data loss), which is a risky UX pattern.
**Action:** Implemented a standard confirmation dialog using the globally available 'confirm' function before executing the destructive clear operation, improving overall safety and aligning with expected UX for irreversible actions.
