import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('tries both demo languages and keeps the real workspace and its backup separate', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'CloseList' })).toBeVisible()
  await expect(page.getByText('CAD 49')).toBeVisible()
  await expect(page.getByText('for up to five clients')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Enquire about the pilot' })).toHaveAttribute(
    'href', 'mailto:pilot@example.com?subject=CloseList%20pilot%20enquiry',
  )

  await page.getByRole('link', { name: 'Try the demo' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'CloseList demo' })).toBeVisible()
  await page.getByRole('button', { name: 'Mark Bank statement received' }).press('Enter')
  await expect(page.getByText('2 outstanding')).toBeVisible()
  await page.getByRole('button', { name: 'Generate draft' }).press('Enter')
  const body = page.getByRole('textbox', { name: 'Email body' })
  await expect(body).toHaveValue(/Receipts/)
  await expect(body).not.toHaveValue(/Bank statement/)
  await page.getByRole('button', { name: 'Copy body' }).press('Enter')
  await expect(page.getByText('Email body copied.')).toBeVisible()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(await body.inputValue())

  await page.getByRole('button', { name: 'Français' }).press('Enter')
  await page.getByRole('button', { name: 'Mark Reçus received' }).press('Enter')
  await page.getByRole('button', { name: 'Generate draft' }).press('Enter')
  const subject = page.getByRole('textbox', { name: 'Subject' })
  await expect(subject).toHaveValue(/novembre 2026/)
  await expect(body).toHaveValue(/Bonjour,[\s\S]*Relevé bancaire/)
  await expect(body).not.toHaveValue(/Reçus/)
  await page.getByRole('button', { name: 'Copy subject' }).press('Enter')
  await expect(page.getByText('Subject copied.')).toBeVisible()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(await subject.inputValue())
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])

  await page.getByRole('link', { name: 'Open workspace' }).press('Enter')
  await expect(page.getByText('No saved checklists.')).toBeVisible()
  const form = page.getByRole('form', { name: 'New checklist' })
  await form.getByRole('textbox', { name: 'Client alias' }).fill('Workspace QA')
  await form.locator('input[type=month]').fill('2026-12')
  await form.getByRole('textbox', { name: 'Item 1' }).fill('Real workspace test item')
  await form.getByRole('button', { name: 'Save checklist' }).press('Enter')
  await expect(page.getByRole('article', { name: 'Workspace QA December 2026' })).toBeVisible()

  await page.getByRole('link', { name: 'CloseList' }).press('Enter')
  await page.getByRole('link', { name: 'Try the demo' }).press('Enter')
  await expect(page.getByText('3 outstanding')).toBeVisible()
  await expect(page.getByText('Workspace QA')).toHaveCount(0)
  await page.getByRole('button', { name: 'Mark Receipts received' }).press('Enter')
  await page.getByRole('button', { name: 'Reset demo' }).press('Enter')
  await expect(page.getByText('3 outstanding')).toBeVisible()
  await page.getByRole('link', { name: 'Open workspace' }).press('Enter')
  await expect(page.getByRole('article')).toHaveCount(1)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export JSON backup' }).press('Enter'),
  ])
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(backup.checklists).toEqual([
    expect.objectContaining({
      clientAlias: 'Workspace QA',
      period: '2026-12',
      items: [expect.objectContaining({ label: 'Real workspace test item', receivedAt: null })],
    }),
  ])
})
