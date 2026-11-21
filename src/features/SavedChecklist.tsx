import { ArrowUpRight, Check, Mail, Undo2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Checklist } from '../domain/checklist'
import { setItemReceived } from '../storage/checklists'
import DuplicateChecklistForm from './DuplicateChecklistForm'
import ReminderEditor from './ReminderEditor'
import type { ReminderEditorHandle } from './ReminderEditor'

type SavedChecklistProps = {
  checklist: Checklist
  month: string
  outstanding: number
  onUpdate: (checklist: Checklist) => void
  onSave: (checklist: Checklist) => void
}

export default function SavedChecklist({ checklist, month, outstanding, onUpdate, onSave }: SavedChecklistProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const reminderEditor = useRef<ReminderEditorHandle>(null)
  const reminderHeading = useRef<HTMLDivElement>(null)

  function prepareReminder() {
    reminderEditor.current?.prepare()
    reminderHeading.current?.focus({ preventScroll: true })
    reminderHeading.current?.scrollIntoView({ block: 'start' })
  }

  async function updateReceipt(itemId: string, received: boolean) {
    setSaving(true)
    setError('')
    try {
      onUpdate(await setItemReceived(checklist.id, itemId, received))
    } catch {
      setError('Could not update this item. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article
      aria-labelledby={`client-${checklist.id}`}
      className="rounded-lg border border-line bg-white p-4 wrap-anywhere sm:p-6"
    >
      <a href="#saved-heading" className="mb-2 inline-block text-sm font-medium text-brand-700 underline underline-offset-2">
        Saved checklists
      </a>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 id={`client-${checklist.id}`} tabIndex={-1} className="scroll-mt-4 text-[22px] leading-tight font-semibold sm:text-[28px]">
            {checklist.clientAlias}{' '}
            <time dateTime={checklist.period} className="mt-1 block text-sm font-medium text-muted">{month}</time>
          </h3>
          <p className="mt-1 text-sm text-muted">{checklist.language === 'fr' ? 'French (FR)' : 'English (EN)'}</p>
        </div>
        {outstanding > 0 && (
          <button
            type="button"
            className="button button-primary shrink-0 justify-center"
            disabled={saving}
            onClick={prepareReminder}
          >
            <Mail size={16} aria-hidden="true" /> Prepare reminder
          </button>
        )}
      </div>
      {checklist.portalUrl && (
        <a className="mt-1 inline-flex items-start gap-1 text-sm text-brand-700 underline underline-offset-2" href={checklist.portalUrl}>
          <span className="min-w-0">{checklist.portalUrl}</span>
          <ArrowUpRight size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        </a>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold">Requested items</h4>
        <p role="status" className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          {outstanding === 0 && (
            <span className="status-badge status-received">
              <Check size={14} aria-hidden="true" />
              Completed
            </span>
          )}
          <span className={outstanding ? 'status-badge status-outstanding' : 'text-muted'}>
            {outstanding} outstanding
          </span>
        </p>
      </div>
      <ul className="mt-2 divide-y divide-line border-y border-line" role="list">
        {checklist.items.map((item) => {
          const received = item.receivedAt !== null
          return (
            <li key={item.id} className="grid min-h-15 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <span className="col-span-2 min-w-0 font-medium sm:col-span-1">{item.label}</span>
              <span className={`status-badge ${received ? 'status-received' : 'status-outstanding'}`}>
                {received ? 'Received' : 'Outstanding'}
              </span>
              <button
                type="button"
                className="button button-secondary min-w-36 justify-center justify-self-end"
                aria-label={received ? `Undo receipt for ${item.label}` : `Mark ${item.label} received`}
                disabled={saving}
                onClick={() => updateReceipt(item.id, !received)}
              >
                {received ? <Undo2 size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                {received ? 'Undo receipt' : 'Mark received'}
              </button>
            </li>
          )
        })}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
      <div hidden={outstanding === 0} ref={reminderHeading} id={`reminder-${checklist.id}`} tabIndex={-1} className="scroll-mt-4 pt-1">
        <ReminderEditor ref={reminderEditor} checklist={checklist} disabled={saving} />
      </div>
      <DuplicateChecklistForm source={checklist} onSave={onSave} />
      <a href="#workspace-backup" className="mt-3 inline-block text-sm font-medium text-brand-700 underline underline-offset-2">
        Browser storage and backup
      </a>
    </article>
  )
}
