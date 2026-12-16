import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const UsFlagIcon = () => (
  <svg width="42" height="42" viewBox="0 0 42 42" className="rounded-circle flex-shrink-0 shadow-sm" aria-label="USD">
    <defs>
      <clipPath id="usCircleClip">
        <circle cx="21" cy="21" r="21" />
      </clipPath>
    </defs>
    <g clipPath="url(#usCircleClip)">
      <rect width="42" height="42" fill="#ffffff" />
      <rect y="0" width="42" height="3.23" fill="#dc2626" />
      <rect y="6.46" width="42" height="3.23" fill="#dc2626" />
      <rect y="12.92" width="42" height="3.23" fill="#dc2626" />
      <rect y="19.38" width="42" height="3.23" fill="#dc2626" />
      <rect y="25.85" width="42" height="3.23" fill="#dc2626" />
      <rect y="32.31" width="42" height="3.23" fill="#dc2626" />
      <rect y="38.77" width="42" height="3.23" fill="#dc2626" />
      <rect width="21" height="22.6" fill="#1d4ed8" />
      <circle cx="5.5" cy="5.5" r="1.2" fill="#ffffff" />
      <circle cx="10.5" cy="5.5" r="1.2" fill="#ffffff" />
      <circle cx="15.5" cy="5.5" r="1.2" fill="#ffffff" />
      <circle cx="8" cy="10.5" r="1.2" fill="#ffffff" />
      <circle cx="13" cy="10.5" r="1.2" fill="#ffffff" />
      <circle cx="5.5" cy="15.5" r="1.2" fill="#ffffff" />
      <circle cx="10.5" cy="15.5" r="1.2" fill="#ffffff" />
      <circle cx="15.5" cy="15.5" r="1.2" fill="#ffffff" />
    </g>
  </svg>
)

const KenyaFlagIcon = () => (
  <svg width="42" height="42" viewBox="0 0 42 42" className="rounded-circle flex-shrink-0 shadow-sm" aria-label="KES">
    <defs>
      <clipPath id="keCircleClip">
        <circle cx="21" cy="21" r="21" />
      </clipPath>
    </defs>
    <g clipPath="url(#keCircleClip)">
      <rect y="0" width="42" height="11.5" fill="#111827" />
      <rect y="11.5" width="42" height="2" fill="#ffffff" />
      <rect y="13.5" width="42" height="15" fill="#dc2626" />
      <rect y="28.5" width="42" height="2" fill="#ffffff" />
      <rect y="30.5" width="42" height="11.5" fill="#15803d" />
      <line x1="12" y1="7" x2="30" y2="35" stroke="#ffffff" strokeWidth="2.2" />
      <line x1="30" y1="7" x2="12" y2="35" stroke="#ffffff" strokeWidth="2.2" />
      <ellipse cx="21" cy="21" rx="5.5" ry="9.5" fill="#111827" stroke="#ffffff" strokeWidth="1.4" />
      <ellipse cx="21" cy="21" rx="2.2" ry="7.5" fill="#dc2626" />
      <path d="M18.5 14.5 Q21 17 23.5 14.5 M18.5 27.5 Q21 25 23.5 27.5" stroke="#ffffff" strokeWidth="1.2" fill="none" />
    </g>
  </svg>
)

const FxTickerBar = () => {
  const [fxData, setFxData] = useState({ rate: 130.16, change_percent: 0.0 })
  const [loading, setLoading] = useState(true)
  const [amount, setAmount] = useState(1)
  const [isUsdBase, setIsUsdBase] = useState(true)

  useEffect(() => {
    axiosInstance
      .get('/fx-rate/')
      .then((res) => {
        setFxData(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to fetch FX rate:', err)
        setLoading(false)
      })
  }, [])

  const midRate = Number(fxData.rate) || 130.16
  const buyingUsdRate = Number(fxData.buying_rate ?? midRate * 0.985)
  const sellingUsdRate = Number(fxData.selling_rate ?? midRate * 1.015)

  const numericAmount = Math.max(Number(amount) || 0, 0)
  const convertedAmount = isUsdBase ? numericAmount * midRate : numericAmount / midRate

  const formatNum = (val) =>
    val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  return (
    <div
      className="card bg-white border-0 shadow-sm mb-4 text-dark"
      style={{ borderRadius: '16px' }}
    >
      {/* Header Row */}
      <div className="d-flex justify-content-between align-items-center px-4 pt-3 pb-3">
        <div className="d-flex align-items-center gap-2">
          <span className="fw-bold fs-5 text-dark">Forex calculator</span>
          {!loading && (
            <span
              className={`badge rounded-pill ${
                fxData.change_percent >= 0
                  ? 'bg-success-subtle text-success'
                  : 'bg-danger-subtle text-danger'
              }`}
            >
              {fxData.change_percent >= 0 ? '+' : ''}
              {Number(fxData.change_percent || 0).toFixed(2)}%
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn btn-link text-decoration-none p-0 fs-4 lh-1"
          style={{ color: '#e11d48' }}
          onClick={() => setIsUsdBase((prev) => !prev)}
          title="Switch USD / KES"
          aria-label="Swap currency direction"
        >
          &rsaquo;
        </button>
      </div>

      {/* Main Flag & Rate Row */}
      <div
        className="px-4 py-3"
        style={{
          borderTop: '1px dashed rgba(15, 23, 42, 0.14)',
          borderBottom: '1px dashed rgba(15, 23, 42, 0.14)',
        }}
      >
        <div className="row align-items-center g-3">
          <div className="col-5 d-flex align-items-center gap-3">
            {isUsdBase ? <UsFlagIcon /> : <KenyaFlagIcon />}
            <div>
              <div className="fw-bold fs-5 lh-sm text-dark">
                {isUsdBase ? 'USD' : 'KES'}
              </div>
              <div className="text-secondary mt-1">
                {isUsdBase ? '1' : (1 / midRate).toFixed(4)}
              </div>
            </div>
          </div>

          <div className="col-2 d-flex justify-content-center">
            <button
              type="button"
              className="btn btn-sm btn-light border text-dark px-2 py-1"
              onClick={() => setIsUsdBase((prev) => !prev)}
              title="Switch Conversion Direction"
            >
              &#8644;
            </button>
          </div>

          <div className="col-5 d-flex align-items-center justify-content-end gap-3 text-end">
            <div>
              <div className="fw-bold fs-5 lh-sm text-dark">
                {isUsdBase ? 'KES' : 'USD'}
              </div>
              <div className="text-secondary mt-1">
                {isUsdBase ? midRate.toFixed(2) : '1.00'}
              </div>
            </div>
            {isUsdBase ? <KenyaFlagIcon /> : <UsFlagIcon />}
          </div>
        </div>

        {/* Inline Amount Converter Strip */}
        <div
          className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3 pt-3"
          style={{ borderTop: '1px dashed rgba(15, 23, 42, 0.10)' }}
        >
          <div className="d-flex align-items-center gap-2">
            <span className="text-secondary small fw-semibold">
              Amount ({isUsdBase ? 'USD' : 'KES'}):
            </span>
            <input
              type="number"
              min="0"
              step="any"
              className="form-control form-control-sm bg-light text-dark border fw-semibold"
              style={{ width: '125px' }}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="fw-semibold text-dark small">
            Converted:{' '}
            <span className="text-success fw-bold">
              {isUsdBase ? `KES ${formatNum(convertedAmount)}` : `$${formatNum(convertedAmount)}`}
            </span>
          </div>
        </div>
      </div>

      {/* Buying / Selling USD Strip */}
      <div className="row g-0">
        <div
          className="col-6 px-4 py-3"
          style={{ borderRight: '1px dashed rgba(15, 23, 42, 0.14)' }}
        >
          <div className="text-secondary small fw-semibold mb-1">Buying USD</div>
          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="fw-bold fs-5 text-success">
              {buyingUsdRate.toFixed(2)}
            </span>
            <svg width="24" height="16" viewBox="0 0 24 16" fill="none" stroke="#059669" strokeWidth="2.2">
              <path d="M2 13L9 6L13.5 10.5L21.5 2.5M21.5 2.5H16M21.5 2.5V8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <div className="col-6 px-4 py-3">
          <div className="text-secondary small fw-semibold mb-1">Selling USD</div>
          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="fw-bold fs-5 text-danger">
              {sellingUsdRate.toFixed(2)}
            </span>
            <svg width="24" height="16" viewBox="0 0 24 16" fill="none" stroke="#dc2626" strokeWidth="2.2">
              <path d="M2 3L9 10L13.5 5.5L21.5 13.5M21.5 13.5H16M21.5 13.5V8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FxTickerBar