# CL-UX-01 Design Reference

**Status: proposal for review.** This is a repository design reference. It does
not change application behavior and is not a usability study.

Open [the annotated wireframes](wireframes.html) in a browser, or use the frozen
captures below. The page is static; the illustrated controls are not app
controls. The source cards are [CL-UX-01](https://app.notion.com/p/41eebdbbe658816fbc82d0d271230146),
[CL-UX-02](https://app.notion.com/p/41eebdbbe6588179b61bfb84866c4259),
[CL-UX-03](https://app.notion.com/p/41eebdbbe658818ea4e7e041dc99afee), and
[CL-UX-04](https://app.notion.com/p/41eebdbbe658810ab4a6d3e70a84ee55).

## Screens and Evidence

Current captures came from the working CL-07 checkout (`4b8ed60` plus the
existing CL-07 changes). Both Chrome viewports used isolated browser profiles
and fictional records. Current workspace images are scrolled to the relevant
panel or card; the app has no separate close-detail or reminder route.

| Screen | Current 1440px | Current 390px | Proposal 1440px | Proposal 390px |
| --- | --- | --- | --- | --- |
| Client and month overview | [Desktop](evidence/current-overview-1440.jpg) | [Phone](evidence/current-overview-390.jpg) | [Desktop](evidence/proposed-overview-1440.jpg) | [Phone](evidence/proposed-overview-390.jpg) |
| Close detail | [Desktop](evidence/current-detail-1440.jpg) | [Phone](evidence/current-detail-390.jpg) | [Desktop](evidence/proposed-detail-1440.jpg) | [Phone](evidence/proposed-detail-390.jpg) |
| Reminder review | [Desktop](evidence/current-reminder-1440.jpg) | [Phone](evidence/current-reminder-390.jpg) | [Desktop](evidence/proposed-reminder-1440.jpg) | [Phone](evidence/proposed-reminder-390.jpg) |
| Backup entry | [Desktop](evidence/current-backup-1440.jpg) | [Phone](evidence/current-backup-390.jpg) | [Desktop](evidence/proposed-backup-1440.jpg) | [Phone](evidence/proposed-backup-390.jpg) |
| French demo cue | [Desktop](evidence/current-demo-1440.jpg) | [Phone](evidence/current-demo-390.jpg) | [Header examples](wireframes.html#overview) | [Header examples](wireframes.html#overview) |

### Current UI Inspection

- **Overview:** The workspace shows the creation form alongside expanded saved
  checklists on desktop and before them on mobile. Each saved card currently
  carries its alias, month, rows, reminder and duplication controls.
- **Close detail:** An item marked received shows **Received** and **Undo
  receipt**. The remaining items expose **Mark received** and contribute to the
  outstanding count.
- **Reminder:** On the reviewed mobile view, scrolling to the editable body
  takes the client/month heading off-screen. After a keyboard-triggered copy,
  the copy button retains visible focus and the panel reports success. Receipt
  changes currently clear the draft.
- **Backup and demo:** Backup describes browser-local storage and exports all
  real saved checklists. The demo already names fictional records and has no
  workspace backup control. Preserve the underlying isolation.

### Proposed Hierarchy

| Screen or state | Primary action | Context and secondary actions |
| --- | --- | --- |
| Overview, including empty | **New checklist** | Keep each alias/month/status together. Open an existing close and enter backup via secondary navigation. Empty state says **No saved checklists**. |
| Close detail, partial | **Prepare reminder** | Show the selected alias and period above the count and items. Mark received, undo, duplication and backup are secondary. |
| Close detail, complete | None | Show **Completed** and **0 outstanding**. Keep undo and duplication available. Suppress reminder actions. A zero-item record is not creatable today. |
| Review, before generation | **Generate draft** | Show alias, period, language, and saved portal when present. |
| Review, fresh draft | **Copy body** | Copy subject is secondary. Keep field-specific feedback near the matching action. The bookkeeper pastes and sends in their own mail client. |
| Review, stale draft | **Regenerate draft** | Show the language of the visible draft separately from the newly chosen language when they differ. Preserve edits, pause copying and replace text only on explicit regeneration. A completed close still suppresses generation. |
| Backup entry | **Export JSON backup** | Show **All saved checklists in this browser profile**. File selection is secondary. |
| Restore confirmation | **Replace saved checklists** | Show incoming count, Cancel, and local scope. De-emphasize export during confirmation; invalid files never offer replacement. |

## Minimal Tokens and Components

| Token | Proposed value and use |
| --- | --- |
| Typography | System sans, no negative tracking. Screen heading 28px desktop / 22px phone, section heading 16px, body and labels 14px, badge text 12px. |
| Spacing and shape | 4/8/12/16/24/32px spacing. 16px outer phone gutter, 24px desktop panel padding, 40px minimum control height, 60px minimum row height, 6px control and 8px panel radii. Rows grow for wrapped content. |
| Surfaces and text | App surface `#F6F8F8`, panel `#FFFFFF`, ink `#192825`, muted text `#52625F`, divider `#DBE3E1`. Use stronger `#7C918A` where a control needs a visible border. |
| Action and focus | Primary `#143E34` with white text; secondary outlined with dark text. Focus outline 2px `#24604F` with 2px offset. Use label and icon together for mixed-purpose commands. |
| Status and mode | **Outstanding** amber `#FEF3C7 / #78350F`; **Received**, **Completed** and **Local workspace** use `#E9F4F0 / #143E34`. **Demo only** uses `#EEF2FF / #3730A3` with fictional-record wording. Never rely on color alone. |

- **Context header:** Alias, month, and current status stay grouped. Render the
  display month in a `time` element with the existing YYYY-MM value. Backup
  shows browser scope instead of a client/month selection.
- **Saved row and item row:** Let labels wrap before actions move. On phones,
  stack the label above status and control. Keep receipt controls keyboard
  accessible and tie their names to the item.
- **Editor:** Reuse labelled subject/body controls and the existing copy
  fallback. Long values must remain readable; allow wrapping in the subject
  treatment while preserving one logical email subject. Keep status updates
  announced and adjacent to their controls. Show portal text only if saved.
- **Backup panel:** Reuse validation, cancel, replace and status behavior. Keep
  the invalid-file message beside input. The warning and primary action in
  confirmation must say that the operation replaces existing saved checklists.

## Implementation Deltas

| Task | Component mapping and proposed changes |
| --- | --- |
| CL-UX-02 | [App](../../src/App.tsx), [ChecklistForm](../../src/features/ChecklistForm.tsx), [SavedChecklist](../../src/features/SavedChecklist.tsx), and [DuplicateChecklistForm](../../src/features/DuplicateChecklistForm.tsx). Make saved rows scannable and expose existing details with an anchor or disclosure, without adding routing or a data model. Group alias and period; standardize counts and item rows; promote Prepare reminder on partial closes. Keep existing creation, received/undo and rollover behavior. Verify empty, long labels, partial and complete states at both widths. |
| CL-UX-03 | [ReminderEditor](../../src/features/ReminderEditor.tsx) and its placement in SavedChecklist. Repeat alias/month/language in review, show the saved portal, and put Copy subject/body and their feedback next to the fields. Replace the receipt-driven editor reset with a stale indicator and explicit regeneration for edited drafts. Preserve edits until that action and keep the existing outstanding-only templates, complete-close suppression and clipboard fallback. |
| CL-UX-04 | [Theme](../../src/index.css), [PublicSite](../../src/features/PublicSite.tsx), [DemoPage](../../src/features/DemoPage.tsx), and [BackupPanel](../../src/features/BackupPanel.tsx). Align tokens, mode cues, focus, controls and backup entry/confirm/error treatments. Check long EN/FR content and keyboard navigation at both widths. Capture empty, partial, complete, edited reminder and backup error; rerun create → receive → draft → rollover → export/restore and demo isolation. Keep app behavior and storage intact. |

The proposal contains no accounts, cloud sync, automatic sending, or analytics.
It retains the existing pilot enquiry, browser-local storage, and JSON backup
contracts. No data model, demo store, or build configuration changes are needed
for this reference.

## Verification Record

| Command or check | Result |
| --- | --- |
| `npm run dev -- --host 127.0.0.1 --port 4180 --strictPort` | Existing app served locally for synthetic browser inspection. |
| Chrome inspection and screenshot capture at 1440×900 and 390×844 | Created two fictional checklists, marked one item received, generated and edited an outstanding-only draft, checked the clipboard, and inspected the downloaded backup. The backup contained both real-workspace test checklists and preserved the receipt. Entered the French demo before opening the workspace. |
| Chrome capture of `wireframes.html` at both widths | All four proposals rendered at both widths with matching numbered notes and exactly one emphasized action per pictured state. No horizontal page overflow. Selected proposal text contrast pairs measured 6.02:1 or higher and the control boundary on white measured 3.35:1. This check is limited to the wireframes. |
| `npm test` | 29 passed across 6 files. |
| `CLOSELIST_E2E_CHROME=1 npm run test:e2e` | 2 passed, desktop and narrow. Covers both demo languages, clipboard copy, and isolation from real records and backup. |
| `npm run lint` | Passed. |
| `npm run build` | Type check and Vite production build passed; output in `dist/`. |
| `git diff --check` | Passed. |

No `AGENTS.md` was found in the repository or workspace ancestors. These are
browser inspection and automated checks using fictional data, with no user
testing. The production release, Pascal's CL-07 acceptance, and CL-UX-01 sign-off
remain separate from this evidence.
