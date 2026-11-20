type RequestedItem = {
  id: string
  label: string
  receivedAt: string | null
}

const items: RequestedItem[] = [
  { id: 'bank', label: 'Bank statement', receivedAt: null },
  { id: 'card', label: 'Credit card statement', receivedAt: null },
  { id: 'payroll', label: 'Payroll summary', receivedAt: null },
]

export const sampleClose = {
  client: 'Maple Finch Studio',
  period: '2026-10',
  periodLabel: 'October 2026',
  items,
}
