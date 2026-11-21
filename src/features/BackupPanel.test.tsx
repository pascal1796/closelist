// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../App'
import { serializeBackup } from '../domain/backup'
import { createChecklist } from '../domain/checklist'
import { loadChecklists, saveChecklist } from '../storage/checklists'

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function makeChecklist(clientAlias: string, period = '2026-11') {
  return createChecklist({
    clientAlias,
    period,
    language: 'fr',
    portalUrl: '',
    itemLabels: ['Bank statement', 'Receipts'],
  })
}

async function selectFile(text: string) {
  const input = await screen.findByLabelText('Select a JSON backup to import')
  const file = new File([text], 'closelist-backup.json', { type: 'application/json' })
  fireEvent.change(input, { target: { files: [file] } })
}

it('restores an exported backup only after confirmation and keeps records after reload', async () => {
  const first = makeChecklist('Atelier Demo')
  first.items[1].receivedAt = '2026-11-20T12:00:00.000Z'
  const second = makeChecklist('Atelier Demo', '2026-12')
  await saveChecklist(first)
  await saveChecklist(second)
  const json = serializeBackup(await loadChecklists())

  vi.stubGlobal('indexedDB', new IDBFactory())
  const existing = makeChecklist('Existing client')
  await saveChecklist(existing)
  const view = render(<App />)
  await selectFile(json)

  const review = within(await screen.findByRole('group', { name: 'Confirm backup replacement' }))
  expect(review.getByText(/Replace all saved checklists.*2 checklists/)).toBeTruthy()
  const cancel = review.getByRole('button', { name: 'Cancel' })
  await waitFor(() => expect(document.activeElement).toBe(cancel))
  expect(await loadChecklists()).toEqual([existing])
  fireEvent.click(review.getByRole('button', { name: 'Replace saved checklists' }))
  await screen.findByText('Backup restored.')

  view.unmount()
  render(<App />)
  const november = within(await screen.findByRole('article', { name: 'Atelier Demo November 2026' }))
  const december = within(screen.getByRole('article', { name: 'Atelier Demo December 2026' }))
  expect(november.getByRole('button', { name: 'Undo receipt for Receipts' })).toBeTruthy()
  expect(december.getByText('2 outstanding')).toBeTruthy()
  expect(screen.queryByRole('article', { name: 'Existing client November 2026' })).toBeNull()
  expect(await loadChecklists()).toEqual(expect.arrayContaining([first, second]))
})

it('rejects invalid files and leaves existing records intact when a valid restore is cancelled', async () => {
  const existing = makeChecklist('Existing client')
  await saveChecklist(existing)
  const view = render(<App />)
  await selectFile('{')
  expect((await screen.findByRole('alert')).textContent).toBe('This file is not valid JSON.')
  expect(screen.queryByRole('button', { name: 'Replace saved checklists' })).toBeNull()
  expect(await loadChecklists()).toEqual([existing])

  await selectFile(serializeBackup([makeChecklist('Replacement')]))
  const review = within(await screen.findByRole('group', { name: 'Confirm backup replacement' }))
  const cancel = review.getByRole('button', { name: 'Cancel' })
  await waitFor(() => expect(document.activeElement).toBe(cancel))
  fireEvent.click(cancel)
  await screen.findByText('Import cancelled. Saved checklists were kept.')
  expect(screen.queryByRole('button', { name: 'Replace saved checklists' })).toBeNull()
  expect(document.activeElement).toBe(screen.getByLabelText('Select a JSON backup to import'))

  view.unmount()
  render(<App />)
  await screen.findByRole('article', { name: 'Existing client November 2026' })
  expect(await loadChecklists()).toEqual([existing])
})
