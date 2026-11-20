import { ArrowRight, ArrowUpRight, ClipboardCheck, Mail } from 'lucide-react'
import App from '../App'
import closeDesk from '../assets/close-desk.jpg'
import DemoPage from './DemoPage'

const pilotEmail = import.meta.env.VITE_PILOT_ENQUIRY_EMAIL?.trim()
const pilotLink = pilotEmail && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(pilotEmail)
  ? `mailto:${pilotEmail}?subject=CloseList%20pilot%20enquiry`
  : null

function LandingPage() {
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        <img
          src={closeDesk}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover object-[35%_center] sm:object-center"
        />
        <div className="absolute inset-0 -z-10 bg-black/45 sm:bg-black/25" />
        <div className="page-width py-12 sm:py-20 lg:py-24">
          <p className="mb-3 text-sm font-semibold text-emerald-100">Monthly close for bookkeepers</p>
          <h1 className="text-5xl leading-none font-semibold sm:text-6xl">CloseList</h1>
          <p className="mt-5 max-w-60 text-base leading-relaxed text-white sm:max-w-md sm:text-lg">
            Track missing documents and draft client follow-ups in English or French.
          </p>
          <a href="?view=demo" className="button mt-7 bg-white text-brand-900 hover:bg-brand-50">
            Try the demo <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>
      <div className="page-width grid gap-8 py-8 sm:grid-cols-2 sm:gap-12 sm:py-10">
        <section aria-labelledby="pilot-heading">
          <h2 id="pilot-heading" className="text-xl font-semibold">Assisted first close</h2>
          <p className="mt-2">
            <strong className="text-2xl font-semibold">CAD 49</strong>
            <span className="ml-2 text-sm text-muted">for up to five clients</span>
          </p>
          {pilotLink && (
            <a href={pilotLink} className="button mt-4 border border-line bg-white text-brand-700 hover:bg-brand-50">
              <Mail size={16} aria-hidden="true" /> Enquire about the pilot
            </a>
          )}
        </section>
        <section aria-labelledby="quick-start-heading" className="border-t border-line pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
          <h2 id="quick-start-heading" className="text-xl font-semibold">Quick start</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted">
            <li>Create a checklist with a client alias and requested items.</li>
            <li>Mark each item received as it arrives.</li>
            <li>Copy the reminder for outstanding items into your mail client.</li>
            <li>Export a JSON backup of your browser-local records.</li>
          </ol>
        </section>
      </div>
    </main>
  )
}

export default function PublicSite() {
  const view = new URLSearchParams(window.location.search).get('view')
  if (view === 'workspace') return <App />

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="page-width flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
          <a href="./" className="flex items-center gap-2.5 text-lg font-bold">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-900 text-white">
              <ClipboardCheck size={19} aria-hidden="true" />
            </span>
            CloseList
          </a>
          <a href="?view=workspace" className="button text-brand-700 hover:bg-brand-50">
            Open workspace <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </header>
      {view === 'demo' ? <DemoPage /> : <LandingPage />}
    </>
  )
}
