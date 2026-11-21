import { Copy, Mail, RefreshCw, Undo2 } from 'lucide-react'
import { useId, useImperativeHandle, useRef, useState } from 'react'
import type { Ref } from 'react'
import type { Checklist } from '../domain/checklist'
import { buildReminder } from '../domain/reminder'
import type { ReminderDraft } from '../domain/reminder'

const monthOptions = { month: 'long', year: 'numeric', timeZone: 'UTC' } as const
const monthFormatters = {
  en: new Intl.DateTimeFormat('en-CA', monthOptions),
  fr: new Intl.DateTimeFormat('fr-CA', monthOptions),
}
const languageLabels = { en: 'English (EN)', fr: 'French (FR)' }

type Draft = ReminderDraft & { language: Checklist['language']; source: string }

export type ReminderEditorHandle = {
  prepare: () => void
}

export default function ReminderEditor({ checklist, disabled, ref, contextLanguage = 'en' }: {
  checklist: Checklist
  disabled: boolean
  ref?: Ref<ReminderEditorHandle>
  contextLanguage?: Checklist['language']
}) {
  const [language, setLanguage] = useState(checklist.language)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [previousDraft, setPreviousDraft] = useState<Draft | null>()
  const [feedback, setFeedback] = useState<{ draft: Draft | null; field: 'subject' | 'body' | null; message: string } | null>(null)
  const id = useId()
  const subjectInput = useRef<HTMLTextAreaElement>(null)
  const bodyInput = useRef<HTMLTextAreaElement>(null)
  const generateButton = useRef<HTMLButtonElement>(null)
  const outstanding = checklist.items.filter((item) => item.receivedAt === null)
  const source = JSON.stringify([
    checklist.period, checklist.portalUrl, language, outstanding.map(({ id, label }) => [id, label]),
  ])
  const stale = draft !== null && draft.source !== source
  const activeFeedback = !stale && feedback?.draft === draft ? feedback : null
  const month = monthFormatters[contextLanguage].format(new Date(`${checklist.period}-01T00:00:00Z`))

  function generate() {
    const reminder = buildReminder(checklist, language)
    if (!reminder) return
    const generated = { ...reminder, language, source }
    setPreviousDraft(draft)
    setDraft(generated)
    setFeedback({ draft: generated, field: null, message: draft ? 'Draft regenerated.' : 'Draft generated.' })
  }

  function undoGeneration() {
    if (previousDraft === undefined) return
    setDraft(previousDraft)
    setPreviousDraft(undefined)
    if (previousDraft) setLanguage(previousDraft.language)
    setFeedback({
      draft: previousDraft,
      field: null,
      message: previousDraft ? 'Previous draft restored.' : 'Draft removed.',
    })
    generateButton.current?.focus()
  }

  useImperativeHandle(ref, () => ({
    prepare() {
      if (!draft && !disabled) generate()
    },
  }))

  async function copy(field: 'subject' | 'body') {
    if (!draft || stale || disabled) return
    const name = field === 'subject' ? 'Subject' : 'Email body'
    try {
      await navigator.clipboard.writeText(draft[field])
      setFeedback({ draft, field, message: `${name} copied.` })
    } catch {
      const input = (field === 'subject' ? subjectInput : bodyInput).current
      input?.focus()
      input?.select()
      setFeedback({ draft, field, message: `${name} selected. Use your device's copy command.` })
    }
  }

  function edit(field: 'subject' | 'body', value: string) {
    setDraft((current) => current && { ...current, [field]: value })
    setFeedback(null)
  }

  if (outstanding.length === 0) return null

  return (
    <fieldset disabled={disabled} className="mt-4 min-w-0 space-y-4 wrap-anywhere">
      <legend className="mb-2 text-base font-semibold">Review reminder</legend>
      <div className="space-y-1 text-sm">
        <p className="font-semibold">{checklist.clientAlias}</p>
        <time dateTime={checklist.period} lang={contextLanguage} className="block text-muted">{month}</time>
        {checklist.portalUrl && <p className="text-muted">Saved portal: <span className="text-brand-700">{checklist.portalUrl}</span></p>}
      </div>
      <p className="text-sm text-muted">Copy the draft into your own mail client. CloseList sends nothing.</p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="field-label min-w-32 grow">
          <label htmlFor={`${id}-language`}>Draft language</label>
          <select
            id={`${id}-language`}
            className="field-control"
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value === 'fr' ? 'fr' : 'en')
              setFeedback(null)
            }}
          >
            <option value="en">{languageLabels.en}</option>
            <option value="fr">{languageLabels.fr}</option>
          </select>
        </div>
        <button
          ref={generateButton}
          type="button"
          className={`button ${draft && !stale ? 'button-secondary' : 'button-primary'}`}
          aria-describedby={stale ? `${id}-stale` : undefined}
          onClick={generate}
        >
          {draft ? <RefreshCw size={16} aria-hidden="true" /> : <Mail size={16} aria-hidden="true" />}
          {draft ? 'Regenerate draft' : 'Generate draft'}
        </button>
        {previousDraft !== undefined && (
          <button type="button" className="button button-secondary" onClick={undoGeneration}>
            <Undo2 size={16} aria-hidden="true" />
            Undo draft
          </button>
        )}
      </div>
      <p
        id={`${id}-stale`}
        role="status"
        className={stale ? 'rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900' : 'sr-only'}
      >
        {stale && 'Draft may be out of date. Your edits are kept. Regenerate the draft before using the copy buttons.'}
      </p>
      <p role="status" aria-atomic="true" className="text-sm text-muted empty:m-0">
        {activeFeedback?.field === null && activeFeedback.message}
      </p>
      {draft && (
        <div className="space-y-4">
          <p className="text-sm text-muted">Draft shown: <strong>{languageLabels[draft.language]}</strong></p>
          <div className="space-y-2">
            <label htmlFor={`${id}-subject`} className="block text-sm font-medium">Subject</label>
            <textarea
              id={`${id}-subject`}
              ref={subjectInput}
              className="field-control block h-auto resize-y py-2"
              lang={draft.language}
              rows={2}
              value={draft.subject}
              onChange={(event) => edit('subject', event.target.value.replace(/[\r\n]+/g, ' '))}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button type="button" className="button button-secondary disabled:border-line disabled:bg-surface disabled:text-muted" disabled={stale} onClick={() => copy('subject')}>
                <Copy size={16} aria-hidden="true" />
                Copy subject
              </button>
              <p role="status" aria-atomic="true" className="text-sm text-muted">
                {activeFeedback?.field === 'subject' && activeFeedback.message}
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor={`${id}-body`} className="block text-sm font-medium">Email body</label>
            <textarea
              id={`${id}-body`}
              ref={bodyInput}
              className="field-control block h-auto resize-y py-2"
              lang={draft.language}
              rows={8}
              value={draft.body}
              onChange={(event) => edit('body', event.target.value)}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button type="button" className="button button-primary disabled:border-line disabled:bg-surface disabled:text-muted" disabled={stale} onClick={() => copy('body')}>
                <Copy size={16} aria-hidden="true" />
                Copy body
              </button>
              <p role="status" aria-atomic="true" className="text-sm text-muted">
                {activeFeedback?.field === 'body' && activeFeedback.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </fieldset>
  )
}
