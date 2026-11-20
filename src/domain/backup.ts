import type { Checklist } from './checklist'

const schemaVersion = 1

type Backup = {
  schemaVersion: typeof schemaVersion
  exportedAt: string
  checklists: Checklist[]
}

function hasKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.length === 36 &&
    /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value)
}

function isLabel(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value
}

function isTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}

function isPortalUrl(value: unknown): value is string | null {
  if (value === null) return true
  if (!isLabel(value) || !/^https:\/\//i.test(value)) return false
  const url = URL.parse(value)
  return !!url && url.protocol === 'https:' && !url.username && !url.password
}

function isItem(value: unknown): value is Checklist['items'][number] {
  return hasKeys(value, ['id', 'label', 'receivedAt']) &&
    isId(value.id) && isLabel(value.label) &&
    (value.receivedAt === null || isTimestamp(value.receivedAt))
}

function isChecklist(value: unknown): value is Checklist {
  return hasKeys(value, ['id', 'clientAlias', 'period', 'language', 'portalUrl', 'items']) &&
    isId(value.id) && isLabel(value.clientAlias) &&
    typeof value.period === 'string' && value.period.length === 7 &&
    /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(value.period) &&
    !value.period.startsWith('0000') &&
    (value.language === 'en' || value.language === 'fr') &&
    isPortalUrl(value.portalUrl) &&
    Array.isArray(value.items) && value.items.length > 0 && value.items.every(isItem)
}

export function serializeBackup(checklists: Checklist[]): string {
  const backup: Backup = {
    schemaVersion,
    exportedAt: new Date().toISOString(),
    checklists: checklists.map(({ id, clientAlias, period, language, portalUrl, items }) => ({
      id, clientAlias, period, language, portalUrl,
      items: items.map(({ id, label, receivedAt }) => ({ id, label, receivedAt })),
    })),
  }
  return JSON.stringify(backup, null, 2)
}

export function parseBackup(text: string): Backup {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }

  if (!hasKeys(value, ['schemaVersion', 'exportedAt', 'checklists'])) {
    throw new Error('This file is not a CloseList backup.')
  }
  if (value.schemaVersion !== schemaVersion) {
    throw new Error('This backup version is not supported.')
  }
  if (!isTimestamp(value.exportedAt) || !Array.isArray(value.checklists) ||
    !value.checklists.every(isChecklist)) {
    throw new Error('This backup contains invalid checklist data.')
  }

  const ids = new Set<string>()
  const clientMonths = new Set<string>()
  for (const checklist of value.checklists) {
    const clientMonth = JSON.stringify([checklist.clientAlias, checklist.period])
    if (clientMonths.has(clientMonth)) {
      throw new Error('This backup contains duplicate client months.')
    }
    clientMonths.add(clientMonth)
    for (const { id } of [checklist, ...checklist.items]) {
      const key = id.toLowerCase()
      if (ids.has(key)) throw new Error('This backup contains duplicate record IDs.')
      ids.add(key)
    }
  }

  return { schemaVersion, exportedAt: value.exportedAt, checklists: value.checklists }
}
