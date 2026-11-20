# CloseList

CloseList is a browser-local monthly-close checklist app.

## Run locally

Use Node.js 24 LTS and npm. From the repository root, run:

```sh
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Open the local URL printed by Vite. The page should show Maple Finch Studio for
October 2026 with three requested items: Bank statement, Credit card statement,
and Payroll summary. All three should be marked Outstanding, and the summary
should read **3 outstanding**.

Use **New checklist** to enter a fictional client alias, a month, English or
French, an optional HTTPS portal link, and one or more item labels. Save and
reload to confirm the checklist appears under **Saved checklists**. Add a second
client for the same month and verify that each checklist shows its own items.
Client alias and month must be unique together. Blank item labels and non-HTTPS
portal links are rejected.

Use **Mark received** on a saved checklist item to reduce its outstanding count.
When the count reaches zero, the checklist is **Completed**. Use **Undo receipt**
to make an item outstanding again. Both actions persist after reload.

Saved checklists use IndexedDB in the current browser profile and origin.
Verify reloads at the same local URL. Clearing site data removes saved
checklists. **Export JSON backup** downloads all saved checklists with their
receipt history. Keep the file private. To restore it in another profile, select
the file under **Browser storage and backup** and choose **Replace saved
checklists**. The restore replaces every saved checklist on that profile.
Invalid files and cancelled imports leave existing data intact. Demo data,
attachments, and tracking data are excluded.

`npm test` runs the tests once. `npm run build` type-checks and writes the
production site to `dist/`. Run `npm run preview` to serve that build locally.
