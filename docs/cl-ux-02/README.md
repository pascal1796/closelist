# CL-UX-02 Workspace Verification

This implements the overview and close-detail layouts from the
[CL-UX-01 design reference](../cl-ux-01/README.md). **Open close** focuses the
matching client and month heading on the same page. **Prepare reminder** focuses
the existing draft editor on partial closes. Completed closes show **Completed**
and **0 outstanding**, retain undo and rollover, and have no reminder action.
IndexedDB, checklist rules, and reminder generation were not modified.

## Before and After

Chrome captures use fictional records in isolated profiles. The two records
have the same long French client alias and different months. The selected
November close has a long unbroken request label and one short request label.
The before captures use `develop` at `3955e44`.

| State | Before 1440px | After 1440px | Before 390px | After 390px |
| --- | --- | --- | --- | --- |
| Empty workspace | [Desktop](evidence/before-empty-1440.jpg) | [Desktop](evidence/after-empty-1440.jpg) | [Phone](evidence/before-empty-390.jpg) | [Phone](evidence/after-empty-390.jpg) |
| Overview | [Desktop](evidence/before-overview-1440.jpg) | [Desktop](evidence/after-overview-1440.jpg) | [Phone](evidence/before-overview-390.jpg) | [Phone](evidence/after-overview-390.jpg) |
| Partial close | [Desktop](evidence/before-partial-1440.jpg) | [Desktop](evidence/after-partial-1440.jpg) | [Phone](evidence/before-partial-390.jpg) | [Phone](evidence/after-partial-390.jpg) |
| Completed close | [Desktop](evidence/before-complete-1440.jpg) | [Desktop](evidence/after-complete-1440.jpg) | [Phone](evidence/before-complete-390.jpg) | [Phone](evidence/after-complete-390.jpg) |

Browser inspection confirmed that names and labels wrap without horizontal
page overflow. At 390px, item labels sit above the status and action. Keyboard
activation focused the creation form, the selected close heading and the
reminder editor. Marking November complete removed its reminder action and
kept its undo controls. After reload, November showed zero outstanding and
December still showed one. Zero-item saved records are rejected by the
existing validation; the supported empty state has no saved checklists.

## Checks

| Command | Result |
| --- | --- |
| `npm run dev -- --host 127.0.0.1 --port 4180 --strictPort` | Local Vite server for before/after browser inspection. |
| `npm test` | 29 tests passed across 6 files. |
| `CLOSELIST_E2E_CHROME=1 npm run test:e2e` | 4 browser runs passed (workspace layout and buyer demo at both widths). |
| `npm run lint` | Passed. |
| `npm run build` | TypeScript check and Vite production build passed. |
| `git diff --check` | Passed. |

No `AGENTS.md` was found in the repository or its workspace ancestors. Evidence
comes from automated checks and browser inspection, with no user testing.
Pascal's review and sign-off remain pending.
