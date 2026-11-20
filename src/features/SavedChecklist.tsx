import { ArrowUpRight, Check, Undo2 } from 'lucide-react'
import { useState } from 'react'
import type { Checklist } from '../domain/checklist'
import { setItemReceived } from '../storage/checklists'
import DuplicateChecklistForm from './DuplicateChecklistForm'
import ReminderEditor from './ReminderEditor'

type SavedChecklistProps = {
  checklist: Checklist
  onUpdate: (checklist: Checklist) => void
  onSave: (checklist: Checklist) => void
}

export default function SavedChecklist({ checklist, onUpdate, onSave }: SavedChecklistProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const outstandingItems = checklist.items.filter((item) => item.receivedAt === null)
  const outstanding = outstandingItems.length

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
      className="rounded-lg border border-line bg-white p-4 wrap-anywhere"
    >
      <h3 id={`client-${checklist.id}`} tabIndex={-1} className="flex flex-wrap items-baseline justify-between gap-x-2 font-semibold">
        {checklist.clientAlias}{' '}
        <time dateTime={checklist.period} className="text-xs font-medium text-muted">{checklist.period}</time>
      </h3>
      <p className="mt-1 text-sm text-muted">{checklist.language === 'fr' ? 'French (FR)' : 'English (EN)'}</p>
      {checklist.portalUrl && (
        <a className="mt-1 inline-flex items-start gap-1 text-sm text-brand-700 underline underline-offset-2" href={checklist.portalUrl}>
          {checklist.portalUrl}
          <ArrowUpRight size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        </a>
      )}
      <p role="status" className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium">
        {outstanding === 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-brand-700">
            <Check size={14} aria-hidden="true" />
            Completed
          </span>
        )}
        <span className={outstanding ? 'rounded-md bg-amber-100 px-2 py-1 text-amber-900' : 'text-muted'}>
          {outstanding} outstanding
        </span>
      </p>
      <ul className="mt-3 divide-y divide-line border-t border-line" role="list">
        {checklist.items.map((item) => {
          const received = item.receivedAt !== null
          return (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
              <div className="min-w-0">
                <span>{item.label}</span>
                {received && <p className="text-xs font-medium text-brand-700">Received</p>}
              </div>
              <button
                type="button"
                className="button min-w-36 justify-center border border-line bg-white text-brand-700 hover:bg-brand-50"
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
      {outstanding > 0 && (
        <ReminderEditor
          key={JSON.stringify(outstandingItems.map((item) => item.id))}
          checklist={checklist}
          disabled={saving}
        />
      )}
      <DuplicateChecklistForm source={checklist} onSave={onSave} />
    </article>
  )
}
