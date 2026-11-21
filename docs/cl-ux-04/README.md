# CL-UX-04 Consistency Review

Compared the integrated workspace, reminder, backup, and demo with
[CL-UX-01](../cl-ux-01/README.md) at 1440×900 and 390×844. The review used an
isolated local worktree based on `3955e44` plus the pending CL-UX-02 and CL-UX-03
changes, including one-click reminder preparation and draft undo. Those prior
changes are staged as the comparison baseline in this worktree. CL-UX-04
changes are unstaged. The original worktrees are untouched.

## Findings and fixes

- Form borders used the divider color. Fields and secondary actions now use the
  stronger control boundary from the reference. Primary actions, status
  badges and keyboard focus styling share the same tokens across the workflow.
- The demo now carries a **Demo only** badge, separate from **Local workspace**.
  The French demo's checklist and reminder both display **novembre 2026**.
- The backup panel now states its global browser-profile scope. Export is
  primary on entry; replacement takes emphasis only after valid file selection.
  The file error is associated with its control, and focus returns to the input
  after a rejected file or completed restore.
- In the combined baseline, the workspace test's month locator also matched the
  new month in reminder review. It now checks the selected close heading.
  The backup test waits for the Cancel focus effect before asserting focus.

No checklist, backup schema, demo storage, reminder template, or sending
behavior was added or changed by the consistency pass.

## Browser evidence

Each capture uses fictional records in an isolated Chrome context.

| State | Desktop 1440px | Phone 390px |
| --- | --- | --- |
| Empty workspace | [Desktop](evidence/empty-1440.jpg) | [Phone](evidence/empty-390.jpg) |
| Partial close with long EN/FR labels | [Desktop](evidence/partial-1440.jpg) | [Phone](evidence/partial-390.jpg) |
| Completed close | [Desktop](evidence/complete-1440.jpg) | [Phone](evidence/complete-390.jpg) |
| Edited French reminder and copy feedback | [Desktop](evidence/reminder-edited-1440.jpg) | [Phone](evidence/reminder-edited-390.jpg) |
| Backup error and focused file control | [Desktop](evidence/backup-error-1440.jpg) | [Phone](evidence/backup-error-390.jpg) |
| French demo with mode badge | [Desktop](evidence/demo-1440.jpg) | [Phone](evidence/demo-390.jpg) |

The browser journey covered demo isolation, create, receive, English and
French outstanding-only drafts, editing and copying, completion, rollover,
export, invalid file rejection, and restore in a fresh profile. November kept
its completed state, and December retained two outstanding items after reload.
Tab and Enter checks covered the creation anchor, field focus, close selection,
draft and copy actions, rollover and restore confirmation. File selection was
simulated through the browser input. No horizontal page overflow was observed;
long EN/FR names and labels wrapped, and the draft fields had no horizontal
scrolling.

Measured rendered contrast pairs: field border on white **3.35:1**, field text
on white **15.31:1**, keyboard outline on white **7.34:1**, primary text on
green **11.88:1**, demo badge **8.88:1**, outstanding badge **8.15:1**. These
checks are limited to the named pairs in Chrome.

## Commands and results

| Command | Result |
| --- | --- |
| `npm ci --offline --cache /tmp/closelist-npm-cache` | Clean dependency install passed. |
| `npm run dev -- --host 127.0.0.1 --port 4182 --strictPort` | Local review preview started. |
| `npm test` | 30 passed across 6 test files. |
| `CLOSELIST_UX04_EVIDENCE=1 CLOSELIST_E2E_CHROME=1 npm run test:e2e` | 6 passed across desktop and narrow projects; generated the screenshots above. |
| `npm run lint` | Passed. |
| `npm run build` | TypeScript and Vite production build passed. |
| `git diff --check` and `git diff --cached --check` | Both passed. |

No `AGENTS.md` was found. This is browser inspection and automated testing
using synthetic data. Safari, Firefox, and assistive technology testing were
outside this pass. The existing overview still uses anchors to separate close
cards on one page. This pass leaves that navigation model intact.
Pascal's review and sign-off are pending.
