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

it('renders the sample monthly close with three outstanding requests', async () => {
  render(<App />)
  await screen.findByText('No saved checklists.')

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Monthly close')
  expect(screen.getByText('Maple Finch Studio')).toBeTruthy()
  expect(screen.getByText('October 2026').getAttribute('datetime')).toBe('2026-10')

  const requests = screen.getByRole('region', { name: 'Requested items' })
  expect(within(requests).getByText('3 outstanding')).toBeTruthy()
  const rows = within(requests).getAllByRole('listitem')
  const labels = ['Bank statement', 'Credit card statement', 'Payroll summary']

  expect(rows).toHaveLength(labels.length)
  rows.forEach((row, index) => {
    expect(within(row).getByText(labels[index])).toBeTruthy()
    expect(within(row).getByText('Outstanding')).toBeTruthy()
  })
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
  await screen.findByRole('article', { name: 'Atelier Demo 2026-11' })

  view.unmount()
  const reloaded = render(<App />)
  await screen.findByRole('article', { name: 'Atelier Demo 2026-11' })
  fillChecklist('Cedar Office', 'Payroll journal')
  submitChecklist()
  await screen.findByRole('article', { name: 'Cedar Office 2026-11' })

  reloaded.unmount()
  render(<App />)
  const first = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))
  const second = within(screen.getByRole('article', { name: 'Cedar Office 2026-11' }))
  expect(first.getByText('French (FR)', { selector: 'p' })).toBeTruthy()
  expect(first.getByRole('link', { name: portal }).getAttribute('href')).toBe(portal)
  expect(first.getAllByRole('listitem')).toHaveLength(2)
  expect(first.getByText('Bank statement')).toBeTruthy()
  expect(first.getByText('Receipts')).toBeTruthy()
  expect(second.getByText('English (EN)', { selector: 'p' })).toBeTruthy()
  expect(second.queryByRole('link')).toBeNull()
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
  const saved = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))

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
  const firstClient = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))
  expect(firstClient.getByText('2 outstanding')).toBeTruthy()

  fillChecklist('Cedar Office', 'Receipts')
  submitChecklist()
  const secondClient = within(await screen.findByRole('article', { name: 'Cedar Office 2026-11' }))
  fireEvent.click(firstClient.getByRole('button', { name: 'Mark Receipts received' }))
  await firstClient.findByText('1 outstanding')
  expect(secondClient.getByRole('button', { name: 'Mark Receipts received' })).toBeTruthy()

  firstView.unmount()
  const secondView = render(<App />)
  const firstReload = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))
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
  const completed = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))
  expect(completed.getByText('Completed')).toBeTruthy()
  fireEvent.click(completed.getByRole('button', { name: 'Undo receipt for Receipts' }))
  await completed.findByText('1 outstanding')
  expect(completed.queryByText('Completed')).toBeNull()

  thirdView.unmount()
  render(<App />)
  const reopened = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))
  expect(reopened.getByText('1 outstanding')).toBeTruthy()
  expect(reopened.getByRole('button', { name: 'Mark Receipts received' })).toBeTruthy()
  expect(reopened.getByRole('button', { name: 'Undo receipt for Bank statement' })).toBeTruthy()
  const untouched = within(screen.getByRole('article', { name: 'Cedar Office 2026-11' }))
  expect(untouched.getByText('1 outstanding')).toBeTruthy()
  expect(untouched.getByRole('button', { name: 'Mark Receipts received' })).toBeTruthy()
})

it('generates both languages for a partial close, copies edits, and clears drafts on completion', async () => {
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
  const checklist = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))

  fireEvent.click(checklist.getByRole('button', { name: 'Generate draft' }))
  expect(checklist.getByLabelText('Email body')).toHaveProperty('value', expect.stringContaining('Receipts'))
  fireEvent.click(checklist.getByRole('button', { name: 'Mark Receipts received' }))
  await checklist.findByText('1 outstanding')
  expect(checklist.queryByLabelText('Email body')).toBeNull()

  expect(checklist.getByLabelText('Draft language')).toHaveProperty('value', 'fr')
  fireEvent.click(checklist.getByRole('button', { name: 'Generate draft' }))
  expect(checklist.getByLabelText('Subject')).toHaveProperty('value', expect.stringContaining('novembre 2026'))
  const body = checklist.getByLabelText<HTMLTextAreaElement>('Email body')
  expect(body.value).toContain('Bank statement')
  expect(body.value).toContain(portal)
  expect(body.value).not.toContain('Receipts')

  fireEvent.change(checklist.getByLabelText('Draft language'), { target: { value: 'en' } })
  fireEvent.click(checklist.getByRole('button', { name: 'Generate draft' }))
  expect(checklist.getByLabelText('Subject')).toHaveProperty('value', expect.stringContaining('November 2026'))
  expect(body.value).toContain('Hello,')
  expect(body.value).toContain(portal)
  expect(body.value).not.toContain('Receipts')

  fireEvent.change(checklist.getByLabelText('Subject'), { target: { value: 'Edited subject' } })
  fireEvent.change(body, { target: { value: 'Edited body' } })
  fireEvent.click(checklist.getByRole('button', { name: 'Copy subject' }))
  await checklist.findByText('Subject copied.')
  fireEvent.click(checklist.getByRole('button', { name: 'Copy body' }))
  await checklist.findByText('Email body copied.')
  expect(writeText.mock.calls).toEqual([['Edited subject'], ['Edited body']])

  fireEvent.click(checklist.getByRole('button', { name: 'Mark Bank statement received' }))
  await checklist.findByText('Completed')
  expect(checklist.queryByRole('button', { name: 'Generate draft' })).toBeNull()
  expect(checklist.queryByRole('button', { name: 'Copy body' })).toBeNull()
})

it('focuses and selects the requested field when clipboard access fails', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })
  render(<App />)
  await screen.findByRole('button', { name: 'Save checklist' })
  fillChecklist('Atelier Demo', 'Receipts')
  submitChecklist()
  const checklist = within(await screen.findByRole('article', { name: 'Atelier Demo 2026-11' }))

  fireEvent.click(checklist.getByRole('button', { name: 'Generate draft' }))
  const body = checklist.getByLabelText<HTMLTextAreaElement>('Email body')
  fireEvent.click(checklist.getByRole('button', { name: 'Copy body' }))
  const feedback = await checklist.findByText("Email body selected. Use your device's copy command.")

  expect(feedback.getAttribute('role')).toBe('status')
  expect(document.activeElement).toBe(body)
  expect(body.selectionStart).toBe(0)
  expect(body.selectionEnd).toBe(body.value.length)
})
