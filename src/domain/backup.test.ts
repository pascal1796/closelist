import { expect, it } from 'vitest'
import { parseBackup, serializeBackup } from './backup'
import { createChecklist } from './checklist'

function makeChecklist(period = '2026-11') {
  return createChecklist({
    clientAlias: 'Atelier Demo',
    period,
    language: 'fr',
    portalUrl: 'https://portal.example.com/atelier',
    itemLabels: ['Bank statement', 'Receipts'],
  })
}

it('round trips multiple periods and preserves record IDs and receipts', () => {
  const original = makeChecklist()
  original.items[1].receivedAt = '2026-11-20T12:00:00.000Z'
  const copiedMonth = makeChecklist('2026-12')
  const backup = parseBackup(serializeBackup([original, copiedMonth]))
  expect(backup.schemaVersion).toBe(1)
  expect(backup.checklists).toEqual([original, copiedMonth])
  expect(parseBackup(serializeBackup([])).checklists).toEqual([])
})

it('exports only schema fields', () => {
  const checklist = makeChecklist()
  const extra = {
    ...checklist,
    tracking: true,
    items: checklist.items.map((item) => ({ ...item, attachment: 'not-exported' })),
  }
  expect(parseBackup(serializeBackup([extra])).checklists).toEqual([checklist])
})

it.each([
  ['unsupported version', { schemaVersion: 2 }, /version is not supported/],
  ['invalid date', { exportedAt: '2026-02-30T12:00:00.000Z' }, /invalid checklist data/],
  ['unknown field', { tracking: true }, /not a CloseList backup/],
])('rejects %s', (_name, changes, message) => {
  const backup = parseBackup(serializeBackup([makeChecklist()]))
  expect(() => parseBackup(JSON.stringify({ ...backup, ...changes }))).toThrow(message)
})

it('rejects malformed records, unsafe links, repeated IDs, and duplicate client months', () => {
  const first = makeChecklist()
  const second = makeChecklist('2026-12')
  const backup = parseBackup(serializeBackup([first, second]))
  const invalid = [
    { ...second, portalUrl: 'http://portal.example.com' },
    { ...second, portalUrl: 'https://name:secret@portal.example.com' },
    { ...second, period: '2026-13' },
    { ...second, items: [{ ...second.items[0], label: '  ' }] },
    { ...second, items: [{ ...second.items[0], receivedAt: '2026-11-31T12:00:00.000Z' }] },
    { ...second, items: [{ ...second.items[0], attachment: 'file' }] },
    { ...second, items: [first.items[0]] },
    { ...second, id: first.id },
    { ...second, period: first.period },
  ]
  for (const checklist of invalid) {
    expect(() => parseBackup(JSON.stringify({ ...backup, checklists: [first, checklist] }))).toThrow()
  }
  expect(() => parseBackup('{')).toThrow('This file is not valid JSON.')
})
