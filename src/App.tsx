import { ArrowRight, ClipboardCheck, FolderOpen, HardDrive, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Checklist } from './domain/checklist'
import BackupPanel from './features/BackupPanel'
import ChecklistForm from './features/ChecklistForm'
import SavedChecklist from './features/SavedChecklist'
import { loadChecklists, replaceChecklists } from './storage/checklists'

const monthFormatter = new Intl.DateTimeFormat('en-CA', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
})

function App() {
  const [checklists, setChecklists] = useState<Checklist[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [restoreCount, setRestoreCount] = useState(0)
  const savedCloses = checklists.map((checklist) => ({
    checklist,
    month: monthFormatter.format(new Date(`${checklist.period}-01T00:00:00Z`)),
    outstanding: checklist.items.filter((item) => item.receivedAt === null).length,
  }))

  function addChecklist(checklist: Checklist) {
    setChecklists((saved) => saved.some((entry) => entry.id === checklist.id) ? saved : [...saved, checklist])
  }

  function updateChecklist(updated: Checklist) {
    setChecklists((saved) => saved.map((checklist) => checklist.id === updated.id ? updated : checklist))
  }

  async function restoreChecklists(replacement: Checklist[]) {
    setRestoring(true)
    try {
      await replaceChecklists(replacement)
      setChecklists(replacement)
      setRestoreCount((count) => count + 1)
    } finally {
      setRestoring(false)
    }
  }

  useEffect(() => {
    let active = true
    loadChecklists().then(
      (saved) => {
        if (active) setChecklists(saved)
      },
      () => {
        if (active) setLoadFailed(true)
      },
    ).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="page-width flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
          <a href="./" className="flex items-center gap-3 text-lg font-bold">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-900 text-white">
              <ClipboardCheck size={19} aria-hidden="true" />
            </span>
            CloseList
          </a>
          <p className="status-badge status-received">
            <HardDrive size={15} className="shrink-0" aria-hidden="true" />
            Local workspace
          </p>
        </div>
      </header>
      <main className="page-width pt-8 pb-12 sm:pt-11">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">Monthly close</h1>
          {!loading && !loadFailed && (
            <a href="#create-checklist" className="button button-primary" inert={restoring}>
              <Plus size={16} aria-hidden="true" /> New checklist
            </a>
          )}
        </div>
        <section aria-labelledby="saved-heading" inert={restoring} className="mb-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="saved-heading" tabIndex={-1} className="scroll-mt-4 text-lg font-semibold">Saved checklists</h2>
            {!loading && !loadFailed && (
              <a href="#workspace-backup" className="text-sm font-medium text-brand-700 underline underline-offset-2">
                Browser storage and backup
              </a>
            )}
          </div>
          {loading && <p role="status" className="text-sm text-muted">Loading checklists</p>}
          {loadFailed && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              Could not load saved checklists. Reload to try again.
            </p>
          )}
          {!loading && !loadFailed && savedCloses.length === 0 && (
            <p className="flex items-center gap-2.5 border-t border-dashed border-line pt-3 text-sm text-muted">
              <FolderOpen size={17} className="shrink-0" aria-hidden="true" />
              No saved checklists.
            </p>
          )}
          {savedCloses.length > 0 && (
            <ul className="divide-y divide-line rounded-lg border border-line bg-white" role="list">
              {savedCloses.map(({ checklist, month, outstanding }) => (
                <li key={checklist.id} className="grid min-h-15 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                  <div className="col-span-2 min-w-0 wrap-anywhere sm:col-span-1">
                    <p className="font-semibold">{checklist.clientAlias}</p>
                    <time dateTime={checklist.period} className="text-sm text-muted">{month}</time>
                  </div>
                  <span className={`status-badge ${outstanding ? 'status-outstanding' : 'status-received'}`}>
                    {outstanding ? `${outstanding} outstanding` : 'Completed'}
                  </span>
                  <a
                    href={`#client-${checklist.id}`}
                    aria-label={`Open close for ${checklist.clientAlias}, ${month}`}
                    className="button button-secondary justify-self-end"
                  >
                    Open close <ArrowRight size={14} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        {savedCloses.length > 0 && (
          <section aria-labelledby="close-details" inert={restoring} className="mb-8 border-t border-line pt-5">
            <h2 id="close-details" className="mb-3 text-lg font-semibold">Close details</h2>
            <ul key={restoreCount} className="space-y-4" role="list">
              {savedCloses.map(({ checklist, month, outstanding }) => (
                <li key={checklist.id}>
                  <SavedChecklist
                    checklist={checklist}
                    month={month}
                    outstanding={outstanding}
                    onUpdate={updateChecklist}
                    onSave={addChecklist}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        {!loading && !loadFailed && (
          <div className="border-t border-line pt-6">
            <div className="max-w-2xl">
              <div id="create-checklist" tabIndex={-1} className="scroll-mt-4" inert={restoring}>
                <ChecklistForm onSave={addChecklist} />
              </div>
              <div id="workspace-backup" tabIndex={-1} className="scroll-mt-4">
                <BackupPanel onRestore={restoreChecklists} />
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  )
}

export default App
