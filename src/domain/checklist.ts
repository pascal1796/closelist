type Language = 'en' | 'fr'

export type Checklist = {
  id: string
  clientAlias: string
  period: string
  language: Language
  portalUrl: string | null
  items: { id: string; label: string; receivedAt: string | null }[]
}

type ChecklistDraft = {
  clientAlias: string
  period: string
  language: string
  portalUrl: string
  itemLabels: string[]
}

export function createChecklist(draft: ChecklistDraft): Checklist {
  const clientAlias = draft.clientAlias.trim()
  if (!clientAlias) throw new Error('Enter a client alias.')

  if (!/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(draft.period) || draft.period.startsWith('0000')) {
    throw new Error('Enter a month in YYYY-MM format.')
  }

  const { language } = draft
  if (language !== 'en' && language !== 'fr') {
    throw new Error('Select English or French.')
  }

  const labels = draft.itemLabels.map((label) => label.trim())
  if (!labels.length || labels.some((label) => !label)) {
    throw new Error('Enter a label for every item.')
  }

  const portal = draft.portalUrl.trim()
  const url = portal ? URL.parse(portal) : null
  if (portal && (!url || !/^https:\/\//i.test(portal) || url.username || url.password)) {
    throw new Error('Enter a full HTTPS portal link without a username or password.')
  }

  return {
    id: crypto.randomUUID(),
    clientAlias,
    period: draft.period,
    language,
    portalUrl: url?.href ?? null,
    items: labels.map((label) => ({ id: crypto.randomUUID(), label, receivedAt: null })),
  }
}

export function duplicateChecklist(source: Checklist, period: string): Checklist {
  const copy = createChecklist({
    clientAlias: source.clientAlias,
    period,
    language: source.language,
    portalUrl: source.portalUrl ?? '',
    itemLabels: source.items.map((item) => item.label),
  })
  if (copy.period <= source.period) {
    throw new Error('Choose a month after the original checklist.')
  }
  return copy
}
