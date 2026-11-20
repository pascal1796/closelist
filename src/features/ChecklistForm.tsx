import { Check, ListPlus, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createChecklist } from '../domain/checklist'
import type { Checklist } from '../domain/checklist'
import { saveChecklist } from '../storage/checklists'

export default function ChecklistForm({ onSave }: { onSave: (checklist: Checklist) => void }) {
  const [itemIds, setItemIds] = useState([0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const input = new FormData(form)
    setError('')
    setSavedMessage('')

    let checklist: Checklist
    try {
      checklist = createChecklist({
        clientAlias: String(input.get('clientAlias') ?? ''),
        period: String(input.get('period') ?? ''),
        language: String(input.get('language') ?? ''),
        portalUrl: String(input.get('portalUrl') ?? ''),
        itemLabels: input.getAll('item').map(String),
      })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check the form and try again.')
      return
    }

    setSaving(true)
    try {
      await saveChecklist(checklist)
      form.reset()
      setItemIds([0])
      onSave(checklist)
      setSavedMessage('Checklist saved.')
    } catch (error) {
      setError(error instanceof DOMException && error.name === 'ConstraintError'
        ? 'A checklist already exists for this client alias and month.'
        : 'Could not save the checklist on this browser. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      aria-labelledby="new-checklist-heading"
      className="rounded-lg border border-line bg-white shadow-xs"
      onSubmit={submit}
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-6">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-50 text-brand-700">
          <ListPlus size={18} aria-hidden="true" />
        </span>
        <h2 id="new-checklist-heading" className="text-lg font-semibold">New checklist</h2>
      </div>
      <fieldset disabled={saving} className="min-w-0">
        <div className="grid gap-x-4 gap-y-4 px-4 py-5 sm:grid-cols-2 sm:px-6">
          <label className="field-label">
            Client alias
            <input className="field-control" name="clientAlias" required />
          </label>
          <label className="field-label">
            Month
            <input className="field-control" name="period" type="month" placeholder="YYYY-MM" required />
          </label>
          <label className="field-label">
            Preferred language
            <select className="field-control" name="language" defaultValue="en">
              <option value="en">English (EN)</option>
              <option value="fr">French (FR)</option>
            </select>
          </label>
          <label className="field-label">
            <span>Portal link <span className="font-normal text-muted">(optional)</span></span>
            <input className="field-control" name="portalUrl" type="url" placeholder="https://" />
          </label>
        </div>
        <div className="border-t border-line px-4 py-5 sm:px-6">
          <fieldset className="min-w-0 space-y-3">
            <legend className="mb-3 text-sm font-semibold">Item labels</legend>
            {itemIds.map((id, index) => (
              <div className="flex items-end gap-2" key={id}>
                <label className="field-label grow">
                  Item {index + 1}
                  <input className="field-control" name="item" required />
                </label>
                {itemIds.length > 1 && (
                  <button
                    type="button"
                    className="button size-10 shrink-0 justify-center border border-line px-0 text-muted hover:bg-red-50 hover:text-red-700"
                    aria-label={`Remove item ${index + 1}`}
                    title={`Remove item ${index + 1}`}
                    onClick={() => setItemIds((ids) => ids.filter((item) => item !== id))}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="button border border-line bg-white text-brand-700 hover:bg-brand-50"
              onClick={() => setItemIds((ids) => [...ids, ids[ids.length - 1] + 1])}
            >
              <Plus size={16} aria-hidden="true" />
              Add item
            </button>
          </fieldset>
        </div>
        {error && (
          <p role="alert" className="mx-4 mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:mx-6">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-lg border-t border-line bg-surface px-4 py-4 sm:px-6">
          <p role="status" className="flex items-center gap-2 text-sm font-medium text-brand-700">
            {savedMessage && <><Check size={16} aria-hidden="true" />{savedMessage}</>}
          </p>
          <button className="button ml-auto bg-brand-900 text-white hover:bg-brand-700" type="submit">
            <Save size={16} aria-hidden="true" />
            {saving ? 'Saving checklist' : 'Save checklist'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
