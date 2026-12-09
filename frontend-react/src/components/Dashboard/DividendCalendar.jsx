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

const WHT_RATE = 0.05 // 5% resident WHT for NSE-listed dividends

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
    <div className="card bg-dark border-secondary p-4 shadow mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold text-light m-0">📅 Kenyan Dividend & Book-Closure Calendar</h4>
          <small className="text-muted">
            Tracks NSE interim &amp; final payouts, CDSC book-closure dates, and net cash after 5% resident WHT
          </small>
        </div>
        <span className="badge bg-info text-dark">5% Final Resident WHT</span>
      </div>

      {/* Filter & Position Size Controls */}
      <div className="row g-3 bg-black bg-opacity-25 p-3 rounded mb-3 border border-secondary align-items-end">
        <div className="col-md-7">
          <label className="form-label small text-muted d-block mb-1">Filter by Sector</label>
          <div className="d-flex flex-wrap gap-2">
            {sectors.map((sec) => (
              <button
                key={sec}
                type="button"
                className={`btn btn-sm ${
                  sectorFilter === sec ? 'btn-primary' : 'btn-outline-secondary text-light'
                }`}
                onClick={() => setSectorFilter(sec)}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        <div className="col-md-5">
          <label className="form-label small text-muted mb-1">
            Assumed Share Holding (for Net Cash Estimate)
          </label>
          <input
            type="number"
            min="0"
            step="100"
            className="form-control bg-secondary text-light border-0"
            value={shareCount}
            onChange={(e) => setShareCount(e.target.value)}
          />
        </div>
      </div>

      {/* Calendar Table */}
      <div className="table-responsive">
        <table className="table table-dark table-hover align-middle mb-0">
          <thead>
            <tr className="text-muted small text-uppercase">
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
                    <div className="fw-bold text-info">{ev.ticker}</div>
                    <div className="small text-muted">{ev.company}</div>
                  </td>
                  <td>
                    <div>{ev.dividendType}</div>
                    <span className={`badge ${isUpcoming ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                      {ev.status}
                    </span>
                  </td>
                  <td>{formatKes(ev.grossPerShare)}</td>
                  <td className="text-success fw-semibold">{formatKes(netPerShare)}</td>
                  <td>{ev.bookClosure}</td>
                  <td>{ev.paymentDate}</td>
                  <td className="fw-bold text-white">+{formatKes(estNetPayout)}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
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