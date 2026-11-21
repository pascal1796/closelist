// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('starts with an empty workspace without showing demo records', async () => {
  render(<App />)
  const overview = within(await screen.findByRole('region', { name: 'Saved checklists' }))
  expect(await overview.findByText('No saved checklists.')).toBeTruthy()
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Monthly close')
  expect(screen.getByRole('form', { name: 'New checklist' })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: 'Sample checklist' })).toBeNull()
  expect(screen.queryByText('Maple Finch Studio')).toBeNull()
})

function fillChecklist(alias: string, item: string) {
  fireEvent.change(screen.getByLabelText('Client alias'), { target: { value: alias } })
  fireEvent.change(screen.getByLabelText('Month'), { target: { value: '2026-11' } })
  fireEvent.change(screen.getByLabelText('Item 1'), { target: { value: item } })
}

function submitChecklist() {
  fireEvent.click(screen.getByRole('button', { name: 'Save checklist' }))
}

it('creates two independent client checklists and restores both on reload', async () => {
  const view = render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist(' Atelier Demo ', 'Bank statement')
  fireEvent.change(screen.getByLabelText('Preferred language'), { target: { value: 'fr' } })
  const portal = 'https://portal.example.com/atelier'
  fireEvent.change(screen.getByLabelText('Portal link (optional)'), { target: { value: portal } })
  fireEvent.click(screen.getByRole('button', { name: 'Add item' }))
  fireEvent.change(screen.getByLabelText('Item 2'), { target: { value: ' Receipts ' } })
  submitChecklist()
  await screen.findByRole('article', { name: 'Atelier Demo November 2026' })

  view.unmount()
  const reloaded = render(<App />)
  await screen.findByRole('article', { name: 'Atelier Demo November 2026' })
  fillChecklist('Cedar Office', 'Payroll journal')
  submitChecklist()
  await screen.findByRole('article', { name: 'Cedar Office November 2026' })

  reloaded.unmount()
  render(<App />)
  const first = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  const second = within(screen.getByRole('article', { name: 'Cedar Office November 2026' }))
  expect(first.getByText('French (FR)', { selector: 'p' })).toBeTruthy()
  expect(first.getByRole('link', { name: portal }).getAttribute('href')).toBe(portal)
  expect(first.getAllByRole('listitem')).toHaveLength(2)
  expect(first.getByText('Bank statement')).toBeTruthy()
  expect(first.getByText('Receipts')).toBeTruthy()
  expect(second.getByText('English (EN)', { selector: 'p' })).toBeTruthy()
  expect(second.queryByRole('link', { name: /https:\/\// })).toBeNull()
  expect(second.getAllByRole('listitem')).toHaveLength(1)
  expect(second.getByText('Payroll journal')).toBeTruthy()
})

it.each([
  ['   ', '', 'Enter a label for every item.'],
  ['Receipts', 'http://portal.example.com', 'Enter a full HTTPS portal link without a username or password.'],
  ['Receipts', 'javascript:alert(1)', 'Enter a full HTTPS portal link without a username or password.'],
  ['Receipts', 'https://portal.example.com@other.example.com', 'Enter a full HTTPS portal link without a username or password.'],
])('rejects invalid checklist input (%j, %j)', async (item, portal, message) => {
  const view = render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist('Atelier Demo', item)
  fireEvent.change(screen.getByLabelText('Portal link (optional)'), { target: { value: portal } })
  submitChecklist()
  expect((await screen.findByRole('alert')).textContent).toBe(message)
  expect(screen.queryByRole('article')).toBeNull()

  view.unmount()
  render(<App />)
  await screen.findByText('No saved checklists.')
})

it('rejects a duplicate client month without overwriting its saved items', async () => {
  render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist('Atelier Demo', 'Receipts')
  submitChecklist()
  const saved = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))

  fillChecklist('Atelier Demo', 'Replacement')
  submitChecklist()
  expect((await screen.findByRole('alert')).textContent).toBe(
    'A checklist already exists for this client alias and month.',
  )
  expect(within(saved.getByRole('listitem')).getByText('Receipts')).toBeTruthy()
  expect(screen.getByDisplayValue('Replacement')).toBeTruthy()
})

it('persists receipts, completion, and undo without changing another client', async () => {
  const firstView = render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist('Atelier Demo', 'Receipts')
  fireEvent.click(screen.getByRole('button', { name: 'Add item' }))
  fireEvent.change(screen.getByLabelText('Item 2'), { target: { value: 'Bank statement' } })
  submitChecklist()
  const firstClient = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  expect(firstClient.getByText('2 outstanding')).toBeTruthy()

  fillChecklist('Cedar Office', 'Receipts')
  submitChecklist()
  const secondClient = within(await screen.findByRole('article', { name: 'Cedar Office November 2026' }))
  fireEvent.click(firstClient.getByRole('button', { name: 'Mark Receipts received' }))
  await firstClient.findByText('1 outstanding')
  expect(secondClient.getByRole('button', { name: 'Mark Receipts received' })).toBeTruthy()

  firstView.unmount()
  const secondView = render(<App />)
  const firstReload = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  expect(firstReload.getByText('1 outstanding')).toBeTruthy()
  fireEvent.click(firstReload.getByRole('button', { name: 'Undo receipt for Receipts' }))
  await firstReload.findByText('2 outstanding')

  fireEvent.click(firstReload.getByRole('button', { name: 'Mark Receipts received' }))
  await firstReload.findByText('1 outstanding')
  fireEvent.click(firstReload.getByRole('button', { name: 'Mark Bank statement received' }))
  await firstReload.findByText('Completed')
  expect(firstReload.getByText('0 outstanding')).toBeTruthy()

  secondView.unmount()
  const thirdView = render(<App />)
  const completed = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  expect(completed.getByText('Completed')).toBeTruthy()
  fireEvent.click(completed.getByRole('button', { name: 'Undo receipt for Receipts' }))
  await completed.findByText('1 outstanding')
  expect(completed.queryByText('Completed')).toBeNull()

  thirdView.unmount()
  render(<App />)
  const reopened = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  expect(reopened.getByText('1 outstanding')).toBeTruthy()
  expect(reopened.getByRole('button', { name: 'Mark Receipts received' })).toBeTruthy()
  expect(reopened.getByRole('button', { name: 'Undo receipt for Bank statement' })).toBeTruthy()
  const untouched = within(screen.getByRole('article', { name: 'Cedar Office November 2026' }))
  expect(untouched.getByText('1 outstanding')).toBeTruthy()
  expect(untouched.getByRole('button', { name: 'Mark Receipts received' })).toBeTruthy()
})

it('keeps edits through changed receipts and language until explicit regeneration', async () => {
  const writeText = vi.fn(async (_value: string) => {})
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist('Atelier Demo', 'Receipts')
  fireEvent.change(screen.getByLabelText('Preferred language'), { target: { value: 'fr' } })
  const portal = 'https://portal.example.com/atelier'
  fireEvent.change(screen.getByLabelText('Portal link (optional)'), { target: { value: portal } })
  fireEvent.click(screen.getByRole('button', { name: 'Add item' }))
  fireEvent.change(screen.getByLabelText('Item 2'), { target: { value: 'Bank statement' } })
  submitChecklist()
  const checklist = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))

  const review = within(checklist.getByRole('group', { name: 'Review reminder' }))
  expect(review.getByText('Atelier Demo')).toBeTruthy()
  expect(review.getByText('November 2026').getAttribute('datetime')).toBe('2026-11')
  expect(review.getByText(portal)).toBeTruthy()
  expect(review.getByText(/CloseList sends nothing/)).toBeTruthy()
  fireEvent.click(review.getByRole('button', { name: 'Generate draft' }))
  const subject = review.getByLabelText<HTMLTextAreaElement>('Subject')
  const body = review.getByLabelText<HTMLTextAreaElement>('Email body')
  expect(body.value).toContain('Receipts')
  fireEvent.change(subject, { target: { value: 'Edited before receipt' } })
  fireEvent.change(body, { target: { value: 'Keep this note through receipt changes' } })
  fireEvent.click(checklist.getByRole('button', { name: 'Mark Receipts received' }))
  await checklist.findByText('1 outstanding')
  expect(subject.value).toBe('Edited before receipt')
  expect(body.value).toBe('Keep this note through receipt changes')
  expect(review.getByText(/Draft may be out of date/)).toBeTruthy()

  expect(review.getByLabelText('Draft language')).toHaveProperty('value', 'fr')
  const copyBody = review.getByRole('button', { name: 'Copy body' })
  const copySubject = review.getByRole('button', { name: 'Copy subject' })
  expect(copySubject).toHaveProperty('disabled', true)
  expect(copyBody).toHaveProperty('disabled', true)
  fireEvent.click(copyBody)
  expect(writeText).not.toHaveBeenCalled()

  const regenerate = review.getByRole('button', { name: 'Regenerate draft' })
  fireEvent.click(regenerate)
  expect(subject.value).toContain('novembre 2026')
  expect(body.value).toContain('Bank statement')
  expect(body.value).toContain(portal)
  expect(body.value).not.toContain('Receipts')
  expect(review.queryByText(/Draft may be out of date/)).toBeNull()

  fireEvent.change(body, { target: { value: 'Edited French body' } })
  fireEvent.change(review.getByLabelText('Draft language'), { target: { value: 'en' } })
  expect(body.value).toBe('Edited French body')
  expect(body.lang).toBe('fr')
  expect(copyBody).toHaveProperty('disabled', true)
  fireEvent.click(regenerate)
  expect(subject.value).toContain('November 2026')
  expect(body.lang).toBe('en')
  expect(body.value).toContain('Hello,')
  expect(body.value).toContain(portal)
  expect(body.value).not.toContain('Receipts')

  fireEvent.change(subject, { target: { value: 'Edited subject' } })
  fireEvent.change(body, { target: { value: 'Edited body' } })
  fireEvent.click(copySubject)
  await review.findByText('Subject copied.')
  fireEvent.click(copyBody)
  await review.findByText('Email body copied.')
  expect(writeText.mock.calls).toEqual([['Edited subject'], ['Edited body']])

  fireEvent.click(checklist.getByRole('button', { name: 'Mark Bank statement received' }))
  await checklist.findByText('Completed')
  expect(checklist.queryByRole('group', { name: 'Review reminder' })).toBeNull()
  expect(checklist.queryByRole('button', { name: 'Copy body' })).toBeNull()

  fireEvent.click(checklist.getByRole('button', { name: 'Undo receipt for Bank statement' }))
  await checklist.findByText('1 outstanding')
  expect(checklist.getByLabelText('Subject')).toHaveProperty('value', 'Edited subject')
  expect(checklist.getByLabelText('Email body')).toHaveProperty('value', 'Edited body')
})

it.each([
  ['Subject', 'Copy subject'],
  ['Email body', 'Copy body'],
])('focuses and selects %s when clipboard access fails', async (label, button) => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })
  render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist('Atelier Demo', 'Receipts')
  submitChecklist()
  const checklist = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))

  fireEvent.click(checklist.getByRole('button', { name: 'Generate draft' }))
  const field = checklist.getByLabelText<HTMLTextAreaElement>(label)
  fireEvent.click(checklist.getByRole('button', { name: button }))
  const feedback = await checklist.findByText(`${label} selected. Use your device's copy command.`)

  expect(feedback.getAttribute('role')).toBe('status')
  expect(document.activeElement).toBe(field)
  expect(field.selectionStart).toBe(0)
  expect(field.selectionEnd).toBe(field.value.length)
})
