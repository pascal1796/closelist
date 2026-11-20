import { sampleClose } from './demo/sampleClose'

function App() {
  const { client, period, periodLabel, items } = sampleClose
  const outstandingCount = items.filter((item) => item.receivedAt === null).length

  return (
    <>
      <header className="app-header">
        <div className="page-width">CloseList</div>
      </header>
      <main className="page-width">
        <h1>Monthly close</h1>
        <dl className="close-details">
          <div>
            <dt>Client</dt>
            <dd>{client}</dd>
          </div>
          <div>
            <dt>Period</dt>
            <dd><time dateTime={period}>{periodLabel}</time></dd>
          </div>
        </dl>
        <section aria-labelledby="requests-heading">
          <div className="requests-header">
            <h2 id="requests-heading">Requested items</h2>
            <p className="outstanding">{outstandingCount} outstanding</p>
          </div>
          <ul className="requests" role="list">
            {items.map((item) => (
              <li key={item.id}>
                <span>{item.label}</span>
                <span className="item-status">
                  {item.receivedAt === null ? 'Outstanding' : 'Received'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}

export default App
