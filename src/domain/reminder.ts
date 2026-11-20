import type { Checklist } from './checklist'

export type ReminderDraft = {
  subject: string
  body: string
}

export function buildReminder(
  checklist: Checklist,
  language = checklist.language,
): ReminderDraft | null {
  const items = checklist.items.filter((item) => item.receivedAt === null)
  if (items.length === 0) return null

  const month = new Intl.DateTimeFormat(language === 'fr' ? 'fr-CA' : 'en-CA', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${checklist.period}-01T00:00:00Z`))
  const requests = items.map((item) => `- ${item.label}`).join('\n')
  const portal = checklist.portalUrl

  if (language === 'fr') {
    return {
      subject: `Clôture de ${month} : documents manquants`,
      body: [
        'Bonjour,',
        `Pourriez-vous nous transmettre les documents suivants pour la clôture de ${month} ?`,
        requests,
        ...(portal ? [`Vous pouvez déposer les documents dans le portail : ${portal}`] : []),
        'Merci !',
      ].join('\n\n'),
    }
  }

  return {
    subject: `Monthly close for ${month}: outstanding documents`,
    body: [
      'Hello,',
      `Could you please send the following documents for the ${month} close?`,
      requests,
      ...(portal ? [`You can upload the documents to the portal: ${portal}`] : []),
      'Thank you!',
    ].join('\n\n'),
  }
}
