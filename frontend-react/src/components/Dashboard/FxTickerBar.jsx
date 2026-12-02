import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const FxTickerBar = () => {
  const [fxData, setFxData] = useState({ rate: 130.16, change_percent: 0.0 })
  const [loading, setLoading] = useState(true)
  const [amount, setAmount] = useState(1000)
  const [mode, setMode] = useState('USD_TO_KES') // 'USD_TO_KES' or 'KES_TO_USD'

  useEffect(() => {
    axiosInstance.get('/fx-rate/')
      .then((res) => {
        setFxData(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to fetch FX rate:', err)
        setLoading(false)
      })
  }, [])

  const rate = fxData.rate || 130.16
  const convertedValue =
    mode === 'USD_TO_KES' ? (amount * rate).toLocaleString(undefined, { maximumFractionDigits: 2 }) : (amount / rate).toLocaleString(undefined, { maximumFractionDigits: 2 })

  return (
    <div className="card bg-dark border-secondary p-3 shadow-sm mb-4">
      <div className="row align-items-center g-3">
        {/* Live FX Badge & Rate */}
        <div className="col-md-5 d-flex align-items-center gap-3">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-primary">LIVE FX</span>
            <span className="fw-bold text-light">USD / KES</span>
          </div>
          <div className="h4 fw-bold text-success m-0">
            KES {rate.toFixed(2)}
          </div>
          <span className={`badge ${fxData.change_percent >= 0 ? 'bg-success' : 'bg-danger'}`}>
            {fxData.change_percent >= 0 ? '+' : ''}{fxData.change_percent}%
          </span>
        </div>

        {/* Mini Converter Widget */}
        <div className="col-md-7 d-flex align-items-center justify-content-md-end gap-2 flex-wrap">
          <span className="text-muted small">Quick Convert:</span>
          <input
            type="number"
            min="1"
            className="form-control form-control-sm bg-secondary text-light border-0"
            style={{ width: '110px' }}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
          />
          <button
            type="button"
            className="btn btn-sm btn-outline-info"
            onClick={() => setMode(mode === 'USD_TO_KES' ? 'KES_TO_USD' : 'USD_TO_KES')}
            title="Switch Conversion Direction"
          >
            {mode === 'USD_TO_KES' ? 'USD ➔ KES' : 'KES ➔ USD'}
          </button>
          <span className="fw-bold text-info ms-2">
            {mode === 'USD_TO_KES' ? `≈ KES ${convertedValue}` : `≈ $${convertedValue}`}
          </span>
        </div>
      </div>
    </div>
  )
}

export default FxTickerBar