import { Check, RotateCcw, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { createDemoStore } from '../demo/demoStore'
import type { DemoLanguage } from '../demo/demoStore'
import ReminderEditor from './ReminderEditor'

export default function DemoPage() {
  const [store, setStore] = useState(createDemoStore)
  const [language, setLanguage] = useState<DemoLanguage>('en')
  const [resetCount, setResetCount] = useState(0)
  const checklist = store[language]
  const outstanding = checklist.items.filter((item) => item.receivedAt === null)

  function updateReceipt(itemId: string, received: boolean) {
    const receivedAt = received ? new Date().toISOString() : null
    setStore((saved) => ({
      ...saved,
      [language]: {
        ...saved[language],
        items: saved[language].items.map((item) => item.id === itemId ? { ...item, receivedAt } : item),
      },
    }))
  }

  function resetDemo() {
    setStore(createDemoStore())
    setResetCount((count) => count + 1)
  }

  return (
    <main className="page-width py-8 sm:py-11">
      <h1 className="text-3xl font-semibold sm:text-4xl">CloseList demo</h1>
      <p className="mt-2 text-sm text-muted">Fictional records. Demo changes stay out of your workspace and backups.</p>
      <div className="my-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Demo language" className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
          <button type="button" aria-pressed={language === 'en'} className="button aria-pressed:bg-brand-50 aria-pressed:text-brand-900" onClick={() => setLanguage('en')}>
            English
          </button>
          <button type="button" aria-pressed={language === 'fr'} className="button aria-pressed:bg-brand-50 aria-pressed:text-brand-900" onClick={() => setLanguage('fr')}>
            <span lang="fr">Français</span>
          </button>
        </div>
        <button type="button" className="button border border-line bg-white text-brand-700 hover:bg-brand-50" onClick={resetDemo}>
          <RotateCcw size={16} aria-hidden="true" /> Reset demo
        </button>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        <section aria-labelledby="demo-checklist-heading" className="min-w-0">
          <h2 id="demo-checklist-heading" className="text-xl font-semibold">
            <span lang={language}>{checklist.clientAlias}</span>
          </h2>
          <div className="mb-2 mt-1 flex flex-wrap items-center gap-3 text-sm text-muted">
            <time dateTime={checklist.period} lang={language}>{language === 'fr' ? 'novembre 2026' : 'November 2026'}</time>
            <p role="status" className="rounded-md bg-white px-2 py-1 font-medium">
              {outstanding.length ? `${outstanding.length} outstanding` : 'Completed'}
            </p>
          </div>
          <ul className="divide-y divide-line border-y border-line" role="list">
            {checklist.items.map((item) => {
              const received = item.receivedAt !== null
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span lang={language}>{item.label}</span>
                  <button
                    type="button"
                    className="button min-w-36 justify-center border border-line bg-white text-brand-700 hover:bg-brand-50"
                    aria-label={received ? `Undo receipt for ${item.label}` : `Mark ${item.label} received`}
                    onClick={() => updateReceipt(item.id, !received)}
                  >
                    {received ? <Undo2 size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                    {received ? 'Undo receipt' : 'Mark received'}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        {outstanding.length > 0 && (
          <section aria-label="Demo draft" className="min-w-0 border-t border-line pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
            <ReminderEditor
              key={JSON.stringify([language, resetCount, outstanding.map((item) => item.id)])}
              checklist={checklist}
              disabled={false}
            />
          </section>
        )}
      </div>
    </main>
  )
}
