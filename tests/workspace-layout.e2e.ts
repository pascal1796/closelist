import { expect, test } from '@playwright/test'

test('keeps long client and item labels readable and opens the requested month', async ({ page }) => {
  const alias = 'Atelier QuestionnaireDeConformitéIntercompagniesSansSéparateur'
  const item = 'Rapprochements DocumentDeVérificationIntercompagniesSansSéparateur'
  await page.goto('/?view=workspace')
  const overview = page.getByRole('region', { name: 'Saved checklists' })
  await expect(overview.getByText('No saved checklists.')).toBeVisible()
  await page.getByRole('link', { name: 'New checklist', exact: true }).press('Enter')
  await expect(page.locator('#create-checklist')).toBeFocused()

  const form = page.getByRole('form', { name: 'New checklist' })
  for (const period of ['2026-11', '2026-12']) {
    await form.getByRole('textbox', { name: 'Client alias' }).fill(alias)
    await form.locator('input[type=month]').fill(period)
    await form.getByRole('textbox', { name: 'Item 1' }).fill(item)
    await form.getByRole('button', { name: 'Save checklist' }).press('Enter')
    await expect(overview.locator(`time[datetime="${period}"]`)).toBeVisible()
  }

  const december = page.getByRole('article', { name: `${alias} December 2026` })
  const november = page.getByRole('article', { name: `${alias} November 2026` })
  await overview.getByRole('link', { name: `Open close for ${alias}, December 2026` }).press('Enter')
  await expect(december.getByRole('heading', { level: 3 })).toBeFocused()
  await expect(december.getByRole('heading', { level: 3 }).locator('time')).toHaveAttribute('datetime', '2026-12')
  await expect(november.getByRole('heading', { level: 3 })).not.toBeFocused()

  const row = december.getByRole('listitem')
  await expect(row.getByText('Outstanding', { exact: true })).toBeVisible()
  const receipt = row.getByRole('button', { name: `Mark ${item} received` })
  await expect(receipt).toBeVisible()
  const viewport = page.viewportSize()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport?.width)
  if (viewport && viewport.width < 640) {
    const label = await row.getByText(item, { exact: true }).boundingBox()
    const action = await receipt.boundingBox()
    if (!label || !action) throw new Error('The item label and receipt action must both be rendered.')
    expect(label.y + label.height).toBeLessThanOrEqual(action.y)
  }

  const reminder = december.getByRole('button', { name: 'Prepare reminder' })
  await reminder.press('Enter')
  await expect(december.locator('[id^=reminder-]')).toBeFocused()
  await expect(december.getByRole('textbox', { name: 'Subject', exact: true })).toHaveValue(/December 2026/)
  const body = december.getByRole('textbox', { name: 'Email body', exact: true })
  await expect(body).toHaveValue(new RegExp(item))
  const undoDraft = december.getByRole('button', { name: 'Undo draft' })
  await undoDraft.press('Enter')
  await expect(body).toHaveCount(0)
  await expect(december.getByRole('button', { name: 'Generate draft', exact: true })).toBeFocused()
  await expect(december.getByText('Draft removed.')).toBeVisible()
  await expect(december.getByText('1 outstanding')).toBeVisible()

  await reminder.press('Enter')
  await body.fill('Keep this edit')
  await reminder.press('Enter')
  await expect(body).toHaveValue('Keep this edit')
  await december.getByRole('combobox', { name: 'Draft language' }).selectOption('fr')
  await december.getByRole('button', { name: 'Regenerate draft' }).press('Enter')
  await expect(body).toHaveValue(/Bonjour,/)
  await undoDraft.press('Enter')
  await expect(body).toHaveValue('Keep this edit')
  await expect(december.getByRole('combobox', { name: 'Draft language' })).toHaveValue('en')
  await expect(december.getByText('Previous draft restored.')).toBeVisible()
  await receipt.press('Enter')
  await expect(december.getByText('Completed', { exact: true })).toBeVisible()
  await expect(december.getByText('0 outstanding')).toBeVisible()
  await expect(row.getByText('Received', { exact: true })).toBeVisible()
  await expect(reminder).toHaveCount(0)
  await expect(december.getByRole('button', { name: 'Generate draft' })).toHaveCount(0)
  await expect(november.getByText('1 outstanding')).toBeVisible()
  await december.getByRole('link', { name: 'Saved checklists' }).press('Enter')
  await expect(overview.getByRole('heading')).toBeFocused()
})
