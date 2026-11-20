import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createChecklist } from '../domain/checklist'
import { loadChecklists, replaceChecklists, saveChecklist, setItemReceived } from './checklists'

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => vi.unstubAllGlobals())

function makeChecklist(clientAlias: string) {
  return createChecklist({
    clientAlias,
    period: '2026-11',
    language: 'en',
    portalUrl: '',
    itemLabels: ['Receipts', 'Bank statement'],
  })
}

it('rejects a receipt update when the item belongs to a different checklist', async () => {
  const first = makeChecklist('First')
  const second = makeChecklist('Second')
  await saveChecklist(first)
  await saveChecklist(second)

  await expect(setItemReceived(first.id, second.items[0].id, true)).rejects.toThrow(
    'Item not found in this checklist.',
  )
  expect(await loadChecklists()).toEqual(expect.arrayContaining([first, second]))
})

it('keeps both receipt changes when two writes target different items in one checklist', async () => {
  const checklist = makeChecklist('First')
  await saveChecklist(checklist)
  await Promise.all(checklist.items.map((item) => setItemReceived(checklist.id, item.id, true)))

  const [saved] = await loadChecklists()
  expect(saved.items.map((item) => item.receivedAt)).toEqual([expect.any(String), expect.any(String)])
})

it('rolls back the clear and inserts if a restore write fails', async () => {
  const original = makeChecklist('Original')
  await saveChecklist(original)
  const replacement = makeChecklist('Replacement')
  const duplicate = makeChecklist('Replacement')

  await expect(replaceChecklists([replacement, duplicate])).rejects.toMatchObject({ name: 'ConstraintError' })
  expect(await loadChecklists()).toEqual([original])
})
