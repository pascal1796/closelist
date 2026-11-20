import { Copy } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { duplicateChecklist } from '../domain/checklist'
import type { Checklist } from '../domain/checklist'
import { findChecklist, saveChecklist } from '../storage/checklists'

type DuplicateChecklistFormProps = {
  source: Checklist
  onSave: (checklist: Checklist) => void
}

export default function DuplicateChecklistForm({ source, onSave }: DuplicateChecklistFormProps) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [existing, setExisting] = useState<Checklist>()
  const [created, setCreated] = useState<Checklist>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const period = String(new FormData(event.currentTarget).get('period') ?? '')
    setError('')
    setExisting(undefined)
    setCreated(undefined)

    let copy: Checklist
    try {
      copy = duplicateChecklist(source, period)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check the selected month.')
      return
    }

    setSaving(true)
    try {
      await saveChecklist(copy)
      onSave(copy)
      setCreated(copy)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'ConstraintError') {
        setError(`A checklist already exists for ${copy.period}.`)
        const match = await findChecklist(copy.clientAlias, copy.period).catch(() => undefined)
        if (match) {
          onSave(match)
          setExisting(match)
        }
      } else {
        setError('Could not duplicate this checklist. Try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <details className="mt-3 border-t border-line pt-3">
      <summary className="cursor-pointer rounded-sm text-sm font-semibold text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
        Duplicate checklist
      </summary>
      <form className="mt-3" onSubmit={submit}>
        <fieldset disabled={saving} className="flex min-w-0 flex-wrap items-end gap-2">
          <label className="field-label grow">
            New month
            <input className="field-control" name="period" type="month" placeholder="YYYY-MM" required />
          </label>
          <button type="submit" className="button border border-line text-brand-700 hover:bg-brand-50">
            <Copy size={16} aria-hidden="true" />
            {saving ? 'Duplicating' : 'Duplicate to month'}
          </button>
        </fieldset>
        {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
        {existing && (
          <a href={`#client-${existing.id}`} className="text-sm text-brand-700 underline underline-offset-2">
            Open existing checklist
          </a>
        )}
        <p role="status" className="mt-2 text-sm text-muted">
          {created && (
            <>
              Checklist created.{' '}
              <a href={`#client-${created.id}`} className="text-brand-700 underline underline-offset-2">
                Open {created.period} checklist
              </a>
            </>
          )}
        </p>
      </form>
    </details>
  )
}
