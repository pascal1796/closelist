// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../App'
import { createChecklist, duplicateChecklist } from '../domain/checklist'
import { findChecklist, loadChecklists, saveChecklist } from '../storage/checklists'

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function makeSource(clientAlias = 'Atelier Demo') {
  const source = createChecklist({
    clientAlias,
    period: '2026-11',
    language: 'fr',
    portalUrl: 'https://portal.example.com/atelier',
    itemLabels: ['Bank statement', 'Receipts'],
  })
  source.items[1].receivedAt = '2026-11-20T12:00:00.000Z'
  return source
}

it('copies into the selected month with fresh items and preserves prior history after reload', async () => {
  const source = makeSource()
  await saveChecklist(source)
  await saveChecklist(duplicateChecklist(makeSource('Cedar Office'), '2027-01'))

  const view = render(<App />)
  const november = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  fireEvent.click(november.getByText('Duplicate checklist'))
  fireEvent.change(november.getByLabelText('New month'), { target: { value: '2027-01' } })
  fireEvent.click(november.getByRole('button', { name: 'Duplicate to month' }))

  const january = within(await screen.findByRole('article', { name: 'Atelier Demo January 2027' }))
  expect(january.getByText('2 outstanding')).toBeTruthy()
  expect(november.getByText('1 outstanding')).toBeTruthy()
  const copy = await findChecklist(source.clientAlias, '2027-01')
  expect(copy?.id).not.toBe(source.id)
  expect(copy?.portalUrl).toBe(source.portalUrl)
  expect(copy?.language).toBe(source.language)
  expect(copy?.items.map((item) => item.label)).toEqual(['Bank statement', 'Receipts'])
  expect(copy?.items.map((item) => item.receivedAt)).toEqual([null, null])
  expect(copy?.items.every((item) => !source.items.some((original) => original.id === item.id))).toBe(true)
  expect(await findChecklist(source.clientAlias, source.period)).toEqual(source)

  view.unmount()
  render(<App />)
  const reloadedOriginal = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  const reloadedCopy = within(screen.getByRole('article', { name: 'Atelier Demo January 2027' }))
  expect(reloadedOriginal.getByRole('button', { name: 'Undo receipt for Receipts' })).toBeTruthy()
  expect(reloadedCopy.getAllByRole('button', { name: /Mark .* received/ })).toHaveLength(2)
})

it('prevents duplicate months and links to the existing checklist without overwriting it', async () => {
  const source = makeSource()
  const existing = duplicateChecklist(source, '2026-12')
  existing.items[0].receivedAt = '2026-12-03T12:00:00.000Z'
  await saveChecklist(source)
  render(<App />)
  const november = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  // A different tab can create the target after this view loads.
  await saveChecklist(existing)

  fireEvent.click(november.getByText('Duplicate checklist'))
  fireEvent.change(november.getByLabelText('New month'), { target: { value: '2026-12' } })
  fireEvent.click(november.getByRole('button', { name: 'Duplicate to month' }))

  expect((await november.findByRole('alert')).textContent).toBe('A checklist already exists for 2026-12.')
  const link = await november.findByRole('link', { name: 'Open existing checklist' })
  const december = within(screen.getByRole('article', { name: 'Atelier Demo December 2026' }))
  expect(link.getAttribute('href')).toBe(`#${december.getByRole('heading', { level: 3 }).id}`)
  expect(await loadChecklists()).toHaveLength(2)
  expect(await findChecklist(source.clientAlias, '2026-12')).toEqual(existing)
})

it('allows only one copy when two writes race for the same client and month', async () => {
  const source = makeSource()
  await saveChecklist(source)
  const results = await Promise.allSettled([
    saveChecklist(duplicateChecklist(source, '2026-12')),
    saveChecklist(duplicateChecklist(source, '2026-12')),
  ])

  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
  expect(results.find((result) => result.status === 'rejected')).toMatchObject({
    reason: { name: 'ConstraintError' },
  })
  expect(await loadChecklists()).toHaveLength(2)
})

it('rejects the original month and earlier months', () => {
  const source = makeSource()
  expect(() => duplicateChecklist(source, '2026-11')).toThrow('Choose a month after the original checklist.')
  expect(() => duplicateChecklist(source, '2026-10')).toThrow('Choose a month after the original checklist.')
})
