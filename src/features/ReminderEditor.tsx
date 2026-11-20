import { Copy, Mail } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { Checklist } from '../domain/checklist'
import { buildReminder } from '../domain/reminder'
import type { ReminderDraft } from '../domain/reminder'

export default function ReminderEditor({ checklist, disabled }: { checklist: Checklist; disabled: boolean }) {
  const [language, setLanguage] = useState(checklist.language)
  const [draft, setDraft] = useState<(ReminderDraft & { language: Checklist['language'] }) | null>(null)
  const [feedback, setFeedback] = useState('')
  const id = useId()
  const subjectInput = useRef<HTMLInputElement>(null)
  const bodyInput = useRef<HTMLTextAreaElement>(null)

  function generate() {
    const reminder = buildReminder(checklist, language)
    if (!reminder) return
    setDraft({ ...reminder, language })
    setFeedback('Draft generated.')
  }

  async function copy(field: 'subject' | 'body') {
    if (!draft) return
    const name = field === 'subject' ? 'Subject' : 'Email body'
    try {
      await navigator.clipboard.writeText(draft[field])
      setFeedback(`${name} copied.`)
    } catch {
      const input = (field === 'subject' ? subjectInput : bodyInput).current
      input?.focus()
      input?.select()
      setFeedback(`${name} selected. Use your device's copy command.`)
    }
  }

  function edit(field: 'subject' | 'body', value: string) {
    setDraft((current) => current && { ...current, [field]: value })
    setFeedback('')
  }

  return (
    <fieldset disabled={disabled} className="mt-3 min-w-0 space-y-3">
      <legend className="mb-2 text-sm font-semibold">Email reminder</legend>
      <div className="flex flex-wrap items-end gap-2">
        <div className="field-label grow">
          <label htmlFor={`${id}-language`}>Draft language</label>
          <select
            id={`${id}-language`}
            className="field-control"
            value={language}
            onChange={(event) => setLanguage(event.target.value === 'fr' ? 'fr' : 'en')}
          >
            <option value="en">English (EN)</option>
            <option value="fr">French (FR)</option>
          </select>
        </div>
        <button type="button" className="button border border-line text-brand-700 hover:bg-brand-50" onClick={generate}>
          <Mail size={16} aria-hidden="true" />
          Generate draft
        </button>
      </div>
      {draft && (
        <div className="space-y-3">
          <div className="field-label">
            <label htmlFor={`${id}-subject`}>Subject</label>
            <input
              id={`${id}-subject`}
              ref={subjectInput}
              className="field-control"
              lang={draft.language}
              value={draft.subject}
              onChange={(event) => edit('subject', event.target.value)}
            />
          </div>
          <button type="button" className="button border border-line text-brand-700 hover:bg-brand-50" onClick={() => copy('subject')}>
            <Copy size={16} aria-hidden="true" />
            Copy subject
          </button>
          <div className="field-label">
            <label htmlFor={`${id}-body`}>Email body</label>
            <textarea
              id={`${id}-body`}
              ref={bodyInput}
              className="field-control h-auto resize-y py-2"
              lang={draft.language}
              rows={8}
              value={draft.body}
              onChange={(event) => edit('body', event.target.value)}
            />
          </div>
          <button type="button" className="button border border-line text-brand-700 hover:bg-brand-50" onClick={() => copy('body')}>
            <Copy size={16} aria-hidden="true" />
            Copy body
          </button>
        </div>
      )}
      <p role="status" aria-atomic="true" className="text-sm text-muted">{feedback}</p>
    </fieldset>
  )
}
