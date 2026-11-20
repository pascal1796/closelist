import { expect, it } from 'vitest'
import { createChecklist } from './checklist'
import { buildReminder } from './reminder'

function makeChecklist() {
  const checklist = createChecklist({
    clientAlias: 'Atelier Demo',
    period: '2026-11',
    language: 'fr',
    portalUrl: 'https://portal.example.com/atelier',
    itemLabels: ['Bank statement', 'Credit card statement', 'Receipts'],
  })
  checklist.items[2].receivedAt = '2026-11-20T12:00:00.000Z'
  return checklist
}

it.each([
  ['en', 'Monthly close for November 2026: outstanding documents', 'Hello,'],
  ['fr', 'Clôture de novembre 2026 : documents manquants', 'Bonjour,'],
] as const)('builds the %s draft from outstanding labels and the saved portal', (language, subject, greeting) => {
  const draft = buildReminder(makeChecklist(), language)

  expect(draft?.subject).toBe(subject)
  expect(draft?.body).toContain(greeting)
  expect(draft?.body).toContain('- Bank statement\n- Credit card statement')
  expect(draft?.body).not.toContain('Receipts')
  expect(draft?.body).toContain('https://portal.example.com/atelier')
})

it('uses the preferred language and omits the portal sentence when no link is saved', () => {
  const draft = buildReminder({ ...makeChecklist(), portalUrl: null })
  expect(draft?.subject).toContain('novembre 2026')
  expect(draft?.body).not.toContain('portail')
})

it('returns no draft for a complete close in either language', () => {
  const checklist = makeChecklist()
  for (const item of checklist.items) item.receivedAt = '2026-11-20T12:00:00.000Z'

  expect(buildReminder(checklist, 'en')).toBeNull()
  expect(buildReminder(checklist, 'fr')).toBeNull()
})
