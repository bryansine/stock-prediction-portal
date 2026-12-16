import { useState } from 'react'

const NSE_DIVIDEND_EVENTS = [
  {
    id: 'scom-interim',
    ticker: 'SCOM.NR',
    company: 'Safaricom PLC',
    sector: 'Telecoms',
    dividendType: 'Interim',
    grossPerShare: 0.85,
    bookClosure: '2026-03-13',
    paymentDate: '2026-03-31',
    status: 'Paid',
  },
  {
    id: 'kcb-interim',
    ticker: 'KCB.NR',
    company: 'KCB Group PLC',
    sector: 'Banking',
    dividendType: 'Interim',
    grossPerShare: 3.0,
    bookClosure: '2026-09-02',
    paymentDate: '2026-11-10',
    status: 'Paid',
  },
  {
    id: 'eabl-final',
    ticker: 'EABL.NR',
    company: 'East African Breweries',
    sector: 'Beverages',
    dividendType: 'Final',
    grossPerShare: 8.7,
    bookClosure: '2026-10-19',
    paymentDate: '2026-10-31',
    status: 'Paid',
  },
  {
    id: 'absa-interim',
    ticker: 'ABSA.NR',
    company: 'Absa Bank Kenya',
    sector: 'Banking',
    dividendType: 'Interim',
    grossPerShare: 0.5,
    bookClosure: '2026-09-18',
    paymentDate: '2026-10-15',
    status: 'Paid',
  },
  {
    id: 'scbk-interim',
    ticker: 'SCBK.NR',
    company: 'Stanbic Holdings',
    sector: 'Banking',
    dividendType: 'Interim',
    grossPerShare: 1.64,
    bookClosure: '2026-09-01',
    paymentDate: '2026-10-05',
    status: 'Paid',
  },
  {
    id: 'kengen-ff',
    ticker: 'KENG.NR',
    company: 'KenGen PLC',
    sector: 'Energy',
    dividendType: 'First & Final',
    grossPerShare: 0.75,
    bookClosure: '2026-10-29',
    paymentDate: '2027-01-21',
    status: 'Upcoming Payout',
  },
  {
    id: 'kplc-final',
    ticker: 'KPLC.NR',
    company: 'Kenya Power (KPLC)',
    sector: 'Energy',
    dividendType: 'Final',
    grossPerShare: 1.2,
    bookClosure: '2026-11-27',
    paymentDate: '2026-12-31',
    status: 'Upcoming Payout',
  },
]

const WHT_RATE = 0.05

const DividendCalendar = ({ onSelectTicker }) => {
  const [sectorFilter, setSectorFilter] = useState('ALL')
  const [shareCount, setShareCount] = useState(500)

  const sectors = ['ALL', 'Banking', 'Telecoms', 'Beverages', 'Energy']

  const filteredEvents =
    sectorFilter === 'ALL'
      ? NSE_DIVIDEND_EVENTS
      : NSE_DIVIDEND_EVENTS.filter((item) => item.sector === sectorFilter)

  const validShares = Math.max(Number(shareCount) || 0, 0)

  const formatKes = (val) =>
    `KES ${Number(val || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  return (
    <div className="card bg-white border-0 p-4 shadow-sm rounded-4 mb-4 text-dark">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold text-dark m-0">📅 Kenyan Dividend &amp; Book-Closure Calendar</h4>
          <small className="text-secondary">
            Tracks NSE interim &amp; final payouts, CDSC book-closure dates, and net cash after 5% resident WHT
          </small>
        </div>
        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
          5% Final Resident WHT
        </span>
      </div>

      {/* Filter & Position Size Controls */}
      <div className="row g-3 bg-light p-3 rounded-3 mb-3 border align-items-end">
        <div className="col-md-7">
          <label className="form-label small text-secondary fw-semibold d-block mb-1">
            Filter by Sector
          </label>
          <div className="d-flex flex-wrap gap-2">
            {sectors.map((sec) => (
              <button
                key={sec}
                type="button"
                className={`btn btn-sm fw-semibold ${
                  sectorFilter === sec
                    ? 'btn-primary text-white'
                    : 'btn-white bg-white border text-dark'
                }`}
                onClick={() => setSectorFilter(sec)}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        <div className="col-md-5">
          <label className="form-label small text-secondary fw-semibold mb-1">
            Assumed Share Holding (for Net Cash Estimate)
          </label>
          <input
            type="number"
            min="0"
            step="100"
            className="form-control bg-white text-dark border fw-semibold"
            value={shareCount}
            onChange={(e) => setShareCount(e.target.value)}
          />
        </div>
      </div>

      {/* Calendar Table */}
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="bg-light border-bottom">
            <tr className="text-secondary small text-uppercase">
              <th>Ticker</th>
              <th>Type</th>
              <th>Gross / Share</th>
              <th>Net / Share (5% WHT)</th>
              <th>Book Closure</th>
              <th>Payment Date</th>
              <th>Est. Net Payout ({validShares.toLocaleString()} sh)</th>
              <th className="text-end">Chart</th>
            </tr>
          </thead>
          <tbody>
            {filteredEvents.map((ev) => {
              const netPerShare = ev.grossPerShare * (1 - WHT_RATE)
              const estNetPayout = netPerShare * validShares
              const isUpcoming = ev.status === 'Upcoming Payout'

              return (
                <tr key={ev.id}>
                  <td>
                    <div className="fw-bold text-primary">{ev.ticker}</div>
                    <div className="small text-secondary">{ev.company}</div>
                  </td>
                  <td>
                    <div className="text-dark fw-medium">{ev.dividendType}</div>
                    <span
                      className={`badge ${
                        isUpcoming
                          ? 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
                          : 'bg-light text-secondary border'
                      }`}
                    >
                      {ev.status}
                    </span>
                  </td>
                  <td className="text-dark">{formatKes(ev.grossPerShare)}</td>
                  <td className="text-success fw-semibold">{formatKes(netPerShare)}</td>
                  <td className="text-dark">{ev.bookClosure}</td>
                  <td className="text-dark">{ev.paymentDate}</td>
                  <td className="fw-bold text-success">+{formatKes(estNetPayout)}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary fw-semibold"
                      onClick={() => onSelectTicker && onSelectTicker(ev.ticker)}
                    >
                      Analyze
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default DividendCalendar