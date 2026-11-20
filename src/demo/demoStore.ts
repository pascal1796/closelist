import type { Checklist } from '../domain/checklist'

export type DemoLanguage = Checklist['language']

function demoChecklist(language: DemoLanguage, clientAlias: string, labels: string[]): Checklist {
  return {
    id: `demo-${language}`,
    clientAlias,
    period: '2026-11',
    language,
    portalUrl: 'https://example.com/close-portal',
    items: labels.map((label, index) => ({
      id: `demo-${language}-${index}`,
      label,
      receivedAt: null,
    })),
  }
}

export function createDemoStore(): Record<DemoLanguage, Checklist> {
  return {
    en: demoChecklist('en', 'Maple Finch Studio', ['Bank statement', 'Receipts', 'Payroll summary']),
    fr: demoChecklist('fr', 'Atelier Démo', ['Relevé bancaire', 'Reçus', 'Sommaire de paie']),
  }
}
