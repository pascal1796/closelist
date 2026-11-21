import { mkdir, readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

test('creates, receives, drafts, rolls forward and restores a close at this width', async ({ page, browser }) => {
  const alias = 'Atelier des registres ComptabilitéIntercompagniesSansSéparateur'
  const english = 'Bank reconciliation SupportingDocumentsWithoutAnyWordBreaks'
  const french = 'Relevé de rapprochement PiècesJustificativesIntercompagniesSansSéparateur'
  const width = page.viewportSize()!.width

  async function capture(name: string, target?: Locator) {
    if (process.env.CLOSELIST_UX04_EVIDENCE !== '1') return
    const directory = 'docs/cl-ux-04/evidence'
    await mkdir(directory, { recursive: true })
    if (target) await target.evaluate((element) => element.scrollIntoView({ block: 'center' }))
    await page.screenshot({ path: `${directory}/${name}-${width}.jpg`, quality: 82, animations: 'disabled' })
  }

  async function expectNoOverflow(current: Page) {
    expect(await current.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }

  await page.goto('/?view=demo')
  await expect(page.getByText('Demo only', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Export JSON backup' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Français' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Atelier Démo' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Review reminder' }).locator('time')).toHaveText('novembre 2026')
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  await expectNoOverflow(page)
  await capture('demo')

  await page.getByRole('link', { name: 'Open workspace' }).press('Enter')
  await expect(page.getByText('Local workspace', { exact: true })).toBeVisible()
  await expect(page.getByText('No saved checklists.')).toBeVisible()
  await capture('empty')

  const form = page.getByRole('form', { name: 'New checklist' })
  await page.getByRole('link', { name: 'New checklist' }).press('Enter')
  await expect(page.locator('#create-checklist')).toBeFocused()
  const client = form.getByRole('textbox', { name: 'Client alias' })
  await page.keyboard.press('Tab')
  await expect(client).toBeFocused()
  await expect(client).toHaveCSS('outline-color', 'rgb(36, 96, 79)')
  await expect(client).toHaveCSS('outline-width', '2px')
  await expect(client).toHaveCSS('border-top-color', 'rgb(124, 145, 138)')
  await client.fill(alias)
  await form.locator('input[type=month]').fill('2026-11')
  await form.getByLabel('Portal link (optional)').fill('https://example.com/close')
  await form.getByRole('textbox', { name: 'Item 1', exact: true }).fill(english)
  await form.getByRole('button', { name: 'Add item' }).press('Enter')
  await form.getByRole('textbox', { name: 'Item 2', exact: true }).fill(french)
  await form.getByRole('button', { name: 'Save checklist' }).press('Enter')

  const november = page.getByRole('article', { name: `${alias} November 2026` })
  await page.getByRole('link', { name: `Open close for ${alias}, November 2026` }).press('Enter')
  const heading = november.getByRole('heading', { level: 3 })
  await expect(heading).toBeFocused()
  await november.getByRole('button', { name: `Mark ${english} received` }).press('Enter')
  await expect(november.getByText('1 outstanding')).toBeVisible()
  await expectNoOverflow(page)
  await capture('partial', november.getByRole('heading', { name: 'Requested items' }))

  await november.getByRole('button', { name: 'Prepare reminder' }).press('Enter')
  const review = november.getByRole('group', { name: 'Review reminder' })
  const subject = review.getByRole('textbox', { name: 'Subject' })
  const body = review.getByRole('textbox', { name: 'Email body' })
  await expect(subject).toHaveValue(/November 2026/)
  await expect(body).toHaveValue(new RegExp(french))
  await expect(body).not.toHaveValue(new RegExp(english))
  await review.getByRole('combobox', { name: 'Draft language' }).selectOption('fr')
  await expect(review.getByRole('button', { name: 'Copy body' })).toBeDisabled()
  await review.getByRole('button', { name: 'Regenerate draft' }).press('Enter')
  await expect(subject).toHaveValue(/novembre 2026/)
  await expect(body).not.toHaveValue(new RegExp(english))
  const edited = `${await body.inputValue()}\n\nMerci pour votre aide.`
  await body.fill(edited)
  await review.getByRole('button', { name: 'Copy body' }).press('Enter')
  await expect(review.getByText('Email body copied.')).toBeVisible()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(edited)
  for (const field of [subject, body]) {
    expect(await field.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
  }
  await expectNoOverflow(page)
  await capture('reminder-edited', subject)

  await november.getByRole('button', { name: `Mark ${french} received` }).press('Enter')
  await expect(november.getByText('Completed', { exact: true })).toBeVisible()
  await expect(review).toHaveCount(0)
  await capture('complete', heading)
  await november.getByText('Duplicate checklist', { exact: true }).press('Enter')
  await november.getByLabel('New month').fill('2026-12')
  await november.getByRole('button', { name: 'Duplicate to month' }).press('Enter')
  const december = page.getByRole('article', { name: `${alias} December 2026` })
  await expect(december.getByText('2 outstanding')).toBeVisible()
  await expect(november.getByText('0 outstanding')).toBeVisible()

  const backup = page.getByRole('region', { name: 'Browser storage and backup' })
  const upload = backup.getByLabel('Select a JSON backup to import')
  await upload.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await expect(upload).toHaveAccessibleDescription('This file is not valid JSON.')
  await expect(upload).toHaveAttribute('aria-invalid', 'true')
  await expect(upload).toBeFocused()
  await expect(december.getByText('2 outstanding')).toBeVisible()
  await expectNoOverflow(page)
  await capture('backup-error', backup)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    backup.getByRole('button', { name: 'Export JSON backup' }).press('Enter'),
  ])
  const buffer = await readFile(await download.path())
  const exported = JSON.parse(buffer.toString())
  expect(exported.schemaVersion).toBe(1)
  expect(exported.checklists.map((entry: { clientAlias: string }) => entry.clientAlias)).toEqual([alias, alias])

  const fresh = await browser.newContext({ viewport: page.viewportSize()! })
  try {
    const restored = await fresh.newPage()
    await restored.goto(new URL('/?view=workspace', page.url()).href)
    await expect(restored.getByText('No saved checklists.')).toBeVisible()
    const restoreInput = restored.getByLabel('Select a JSON backup to import')
    await restoreInput.setInputFiles({ name: 'closelist-backup.json', mimeType: 'application/json', buffer })
    await expect(restored.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await expect(restored.getByRole('button', { name: 'Export JSON backup' })).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await restored.getByRole('button', { name: 'Replace saved checklists' }).press('Enter')
    await expect(restored.getByText('Backup restored.')).toBeVisible()
    await expect(restoreInput).toBeFocused()
    await restored.reload()
    await expect(restored.getByRole('article', { name: `${alias} November 2026` }).getByText('0 outstanding')).toBeVisible()
    await expect(restored.getByRole('article', { name: `${alias} December 2026` }).getByText('2 outstanding')).toBeVisible()
    await expectNoOverflow(restored)
  } finally {
    await fresh.close()
  }
})
