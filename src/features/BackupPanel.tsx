import { Download } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { parseBackup, serializeBackup } from '../domain/backup'
import type { Checklist } from '../domain/checklist'
import { loadChecklists } from '../storage/checklists'

function downloadBackup(json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `closelist-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function BackupPanel({ onRestore }: {
  onRestore: (checklists: Checklist[]) => Promise<void>
}) {
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState<{ kind: 'export' | 'file' | 'restore'; message: string } | null>(null)
  const errorId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (busy) return
    if (pending) cancelButton.current?.focus()
    else if (error?.kind === 'file' || feedback === 'Backup restored.') fileInput.current?.focus()
  }, [pending, busy, error, feedback])

  async function exportFile() {
    setBusy(true)
    setFeedback('')
    setError(null)
    try {
      downloadBackup(serializeBackup(await loadChecklists()))
      setFeedback('Backup downloaded.')
    } catch {
      setError({ kind: 'export', message: 'Could not download the backup. Try again.' })
    } finally {
      setBusy(false)
    }
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    setBusy(true)
    setPending(null)
    setFeedback('')
    setError(null)
    try {
      setPending(parseBackup(await file.text()))
    } catch (error) {
      setError({ kind: 'file', message: error instanceof Error ? error.message : 'Could not read this backup file.' })
    } finally {
      setBusy(false)
    }
  }

  function cancelRestore() {
    setPending(null)
    setError(null)
    setFeedback('Import cancelled. Saved checklists were kept.')
    fileInput.current?.focus()
  }

  async function confirmRestore() {
    if (!pending || busy) return
    setBusy(true)
    setError(null)
    setFeedback('')
    try {
      await onRestore(pending.checklists)
      setPending(null)
      setFeedback('Backup restored.')
    } catch {
      setError({ kind: 'restore', message: 'Could not restore the backup. Saved checklists were kept.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="backup-heading" className="mt-7 space-y-3 border-t border-line pt-4">
      <h2 id="backup-heading" className="text-lg font-semibold">Browser storage and backup</h2>
      <p className="text-sm font-medium">All saved checklists in this browser profile</p>
      <p className="text-sm text-muted">
        Checklists are stored in this browser profile, without an account or sync. Clearing site data
        removes them. Keep a private JSON backup before clearing data or switching browsers.
      </p>
      <p className="text-sm text-muted">
        Use client aliases and request labels. CloseList stores checklist details and receipt status
        without attachments or tracking.
      </p>
      <button
        type="button"
        className={`button ${pending ? 'button-secondary' : 'button-primary'}`}
        disabled={busy}
        onClick={exportFile}
      >
        <Download size={16} aria-hidden="true" />
        Export JSON backup
      </button>
      {error?.kind === 'export' && <p role="alert" className="text-sm text-red-800">{error.message}</p>}
      <label className="field-label">
        Select a JSON backup to import
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="field-control file:mr-3 file:border-0 file:bg-transparent file:py-2 file:text-brand-700"
          disabled={busy}
          onChange={readFile}
          aria-invalid={error?.kind === 'file' || undefined}
          aria-describedby={error?.kind === 'file' ? errorId : undefined}
        />
      </label>
      {error?.kind === 'file' && <p id={errorId} role="alert" className="text-sm text-red-800">{error.message}</p>}
      {pending && (
        <div role="group" aria-label="Confirm backup replacement" className="space-y-3 rounded-md border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm text-amber-900">
            Replace all saved checklists in this browser with the {pending.checklists.length}
            {' '}{pending.checklists.length === 1 ? 'checklist' : 'checklists'} in this backup?
          </p>
          <div className="flex flex-wrap gap-2">
            <button ref={cancelButton} type="button" className="button button-secondary" disabled={busy} onClick={cancelRestore}>
              Cancel
            </button>
            <button type="button" className="button button-primary" disabled={busy} onClick={confirmRestore}>
              Replace saved checklists
            </button>
          </div>
          {error?.kind === 'restore' && <p role="alert" className="text-sm text-red-800">{error.message}</p>}
        </div>
      )}
      <p role="status" className="text-sm text-muted">{feedback}</p>
    </section>
  )
}
