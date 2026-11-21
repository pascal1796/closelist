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

Open the local URL printed by Vite to see the public landing page. Select **Try the demo** to try synthetic
English and French checklists and copy a reminder. Demo changes live in memory
until you leave or reload and never appear in the workspace or a backup.

Select **Open workspace** to manage saved checklists. A fresh browser profile
starts with no saved checklists. Fictional examples are available in the demo.

Use **New checklist** to enter a fictional client alias, a month, English or
French, an optional HTTPS portal link, and one or more item labels. Save and
reload to confirm the checklist appears under **Saved checklists**. Add a second
client for the same month and verify that each checklist shows its own items.
Client alias and month must be unique together. Blank item labels and non-HTTPS
portal links are rejected.

Use **Mark received** on a saved checklist item to reduce its outstanding count.
When the count reaches zero, the checklist is **Completed**. Use **Undo receipt**
to make an item outstanding again. Both actions persist after reload.

For an incomplete checklist, choose **Prepare reminder** to generate a draft.
To change languages, choose a **Draft language** and select **Regenerate draft**.
**Undo draft** removes the first draft or restores the previous text and
language after regenerating.
Edit the subject and email body, then copy each into your mail client. If the
browser blocks copying, CloseList selects the text so you can copy it manually.
Drafts use the outstanding items and the saved portal link, when present.
Receipt or language changes flag the draft as stale and pause copying. Edits
are kept until explicit regeneration. Completed checklists have no draft controls.

To roll forward a saved checklist, open **Duplicate checklist** and choose a
later month. The copy starts with all items outstanding and keeps the client's
item labels, language, and portal link. The original stays in **Saved checklists**.
If that client already has a checklist for the selected month, CloseList links
to it instead of creating another one.

Saved checklists use IndexedDB in the current browser profile and origin.
Verify reloads at the same local URL. Clearing site data removes saved
checklists. **Export JSON backup** downloads all saved checklists with their
receipt history. Keep the file private. To restore it in another profile, select
the file under **Browser storage and backup** and choose **Replace saved
checklists**. The restore replaces every saved checklist on that profile.
Invalid files and cancelled imports leave existing data intact. Demo data,
attachments, and tracking data are excluded.

## Pilot Enquiries

Set `VITE_PILOT_ENQUIRY_EMAIL` to a public business address you control before
running Vite or building. For local development, set it in `.env.local`.
The public landing page advertises the **CAD 49 assisted first close for up to
five clients** and uses the configured address for the enquiry link. The link
opens the visitor's mail client. Without a valid address, the link is hidden.
Vite embeds the address in the public bundle. Keep credentials out of this
variable.

## Browser Tests

```sh
npx playwright install chromium
npm run test:e2e
```

The Playwright suite starts its own Vite server on port 4177 and runs at desktop
and phone widths. Set `CLOSELIST_E2E_CHROME=1` to use installed Google Chrome
instead of Playwright's bundled Chromium.

`npm test` runs the tests once. `npm run build` type-checks and writes the
production site to `dist/`. Run `npm run preview` to serve that build locally.
