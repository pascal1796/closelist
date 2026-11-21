# CL-UX-03 Reminder Review

This implements the [CL-UX-01 reminder review design](../cl-ux-01/wireframes.html#reminder).
The editor repeats the client alias, month and saved portal. The language
picker chooses the next draft language and the current draft is labelled
with its generated language. The bookkeeper copies into their own mail client.

- On a fresh draft, **Copy body** is primary and **Copy subject** is secondary.
  Each action announces its result next to that field. If Clipboard API access
  fails, CloseList focuses and selects that field for manual copying.
- A change to the receipt list or selected language flags the draft as stale.
  The editable subject and body remain in place. Copy buttons are paused while
  the inputs differ; **Regenerate draft** explicitly replaces the text with the
  current outstanding-only template.
- A completed close has no reminder controls. Undoing a receipt can reopen the
  draft within the same session. Draft edits are not written to IndexedDB.

## Browser Evidence

Chrome inspection used an isolated profile at each viewport and a fictional
November 2026 checklist. The baseline was `develop` at `3955e44`.

| State | Desktop 1440px | Phone 390px |
| --- | --- | --- |
| Before, partial close | [Desktop](evidence/before-1440.jpg) | [Phone](evidence/before-390.jpg) |
| Review, generated in English | [Desktop](evidence/review-1440.jpg) | [Phone](evidence/review-390.jpg) |
| Stale, edited English draft and French selected | [Desktop](evidence/stale-1440.jpg) | [Phone](evidence/stale-390.jpg) |
| French draft with manual selection fallback | [Desktop](evidence/fallback-1440.jpg) | [Phone](evidence/fallback-390.jpg) |

The walkthrough checked client/month/portal context, generated an English
draft with only the outstanding item, edited both fields, and verified that
receipt and language changes preserved those edits. Explicit regeneration
produced the French draft with the updated items. Keyboard activation copied the
subject to the clipboard. With the Clipboard API unavailable, copying the body
selected its full text and displayed field-specific feedback. Completing the
close removed reminder controls. Neither width had horizontal page overflow.
These checks were browser inspection, not user testing.

## Checks

| Command | Result |
| --- | --- |
| `npm ci --offline --cache /tmp/closelist-npm-cache` | Passed in the fresh CL-UX-03 worktree. |
| `npm run dev -- --host 127.0.0.1 --port 4181 --strictPort` | Local preview used for the before/after walkthrough. |
| `npm test` | 30 tests passed across 6 files. |
| `CLOSELIST_E2E_CHROME=1 npm run test:e2e` | 2 passed, desktop and narrow; both demo languages, clipboard and isolation. |
| `npm run lint` | Passed. |
| `npm run build` | TypeScript and Vite production build passed. |
| `git diff --check` | Passed. |

No `AGENTS.md` was found in the repository or workspace ancestors. CL-UX-03 was
verified independently of the pending CL-UX-02 changes. Combined verification
and Pascal's sign-off are pending.
