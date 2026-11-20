import { ArrowUpRight, ClipboardCheck, FileText, FolderOpen, HardDrive } from 'lucide-react'
import { useEffect, useState } from 'react'
import { sampleClose } from './demo/sampleClose'
import type { Checklist } from './domain/checklist'
import ChecklistForm from './features/ChecklistForm'
import { loadChecklists } from './storage/checklists'

function App() {
  const [checklists, setChecklists] = useState<Checklist[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const { client, period, periodLabel, items } = sampleClose
  const outstandingCount = items.filter((item) => item.receivedAt === null).length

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
          <div className="flex items-center gap-3 text-lg font-bold">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-900 text-white">
              <ClipboardCheck size={19} aria-hidden="true" />
            </span>
            CloseList
          </div>
          <p className="flex items-center gap-2 text-xs font-medium text-muted sm:text-sm">
            <HardDrive size={15} className="shrink-0 text-brand-700" aria-hidden="true" />
            Local storage
          </p>
        </div>
      </header>
      <main className="page-width pt-8 pb-12 sm:pt-11">
        <h1 className="mb-6 text-3xl leading-tight font-semibold sm:mb-8 sm:text-4xl">Monthly close</h1>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10">
          <div className="min-w-0">
            {!loading && !loadFailed && (
              <ChecklistForm onSave={(checklist) => setChecklists((saved) => [...saved, checklist])} />
            )}
            {loading && <p role="status" className="text-sm text-muted">Loading checklists</p>}
            {loadFailed && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                Could not load saved checklists. Reload to try again.
              </p>
            )}
          </div>
          <div className="min-w-0 space-y-7">
            <section aria-labelledby="sample-heading" className="border-b border-line pb-4">
              <h2 id="sample-heading" className="mb-3 text-lg font-semibold">Sample checklist</h2>
              <dl className="mb-5 grid grid-cols-2 gap-4 border-y border-line py-3 text-sm">
                <div>
                  <dt className="text-muted">Client</dt>
                  <dd className="mt-0.5 font-medium">{client}</dd>
                </div>
                <div>
                  <dt className="text-muted">Period</dt>
                  <dd className="mt-0.5 font-medium"><time dateTime={period}>{periodLabel}</time></dd>
                </div>
              </dl>
              <section aria-labelledby="requests-heading">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <h3 id="requests-heading" className="text-sm font-semibold">Requested items</h3>
                  <p className="rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">
                    {outstandingCount} outstanding
                  </p>
                </div>
                <ul className="divide-y divide-line" role="list">
                  {items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2.5 text-sm">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <FileText size={16} className="shrink-0 text-muted" aria-hidden="true" />
                        {item.label}
                      </span>
                      <span className="text-xs font-medium text-muted">
                        {item.receivedAt === null ? 'Outstanding' : 'Received'}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </section>
            <section aria-labelledby="saved-heading">
              <h2 id="saved-heading" className="mb-3 text-lg font-semibold">Saved checklists</h2>
              {!loading && !loadFailed && checklists.length === 0 && (
                <p className="flex items-center gap-2.5 border-t border-dashed border-line pt-3 text-sm text-muted">
                  <FolderOpen size={17} className="shrink-0" aria-hidden="true" />
                  No saved checklists.
                </p>
              )}
              <ul className="space-y-3" role="list">
                {checklists.map((checklist) => (
                  <li key={checklist.id}>
                    <article
                      aria-labelledby={`client-${checklist.id}`}
                      className="rounded-lg border border-line bg-white p-4 wrap-anywhere"
                    >
                      <h3 id={`client-${checklist.id}`} className="flex flex-wrap items-baseline justify-between gap-x-2 font-semibold">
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
                      <ul className="mt-3 list-disc space-y-1 border-t border-line pt-2 pl-4 text-sm marker:text-brand-700">
                        {checklist.items.map((item) => <li key={item.id}>{item.label}</li>)}
                      </ul>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
    </>
  )
}

export default App
