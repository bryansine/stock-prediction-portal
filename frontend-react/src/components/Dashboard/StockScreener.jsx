import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const StockScreener = ({ onSelectTicker }) => {
  const [market, setMarket] = useState('NSE')
  const [stocks, setStocks] = useState([])
  const [marketStats, setMarketStats] = useState({ US: 0, NSE: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let ignore = false

    const loadMarketComparison = async () => {
      try {
        const [nseRes, usRes] = await Promise.all([
          axiosInstance.get('/screener/?market=NSE'),
          axiosInstance.get('/screener/?market=US'),
        ])
        if (!ignore) {
          setMarketStats({
            NSE: nseRes.data.average_upside ?? 0,
            US: usRes.data.average_upside ?? 0,
          })
          setStocks(market === 'NSE' ? nseRes.data.stocks : usRes.data.stocks)
          setLoading(false)
        }
      } catch (err) {
        if (!ignore) {
          console.error('Error loading market screener:', err)
          setLoading(false)
        }
      }
    }

    loadMarketComparison()
    return () => {
      ignore = true
    }
  }, [market])

  const formatMarketCap = (cap, currency) => {
    if (!cap) return 'N/A'
    const prefix = currency === 'KES' ? 'KES ' : '$'
    if (cap >= 1e12) return `${prefix}${(cap / 1e12).toFixed(2)}T`
    if (cap >= 1e9) return `${prefix}${(cap / 1e9).toFixed(2)}B`
    return `${prefix}${(cap / 1e6).toFixed(2)}M`
  }

  const formatPrice = (val, currency) => {
    return currency === 'KES' ? `KES ${val.toFixed(2)}` : `$${val.toFixed(2)}`
  }

  return (
    <div className="mt-4">
      {/* Global vs Local Market Comparison Gauge */}
      <div className="card bg-dark border-secondary p-4 shadow mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold text-light mb-1">Global vs. Local Market Momentum Gauge</h5>
            <small className="text-muted">
              30-Day ML Projected Average Upside: Nairobi Securities Exchange (NSE) vs. US Tech
            </small>
          </div>
          <span className="badge bg-info text-dark">Investor Benchmark</span>
        </div>

        <div className="row g-4 align-items-center">
          <div className="col-md-6">
            <div className="d-flex justify-content-between mb-1">
              <span className="fw-semibold text-light">🇰🇪 Nairobi Securities Exchange (NSE)</span>
              <span className={`fw-bold ${marketStats.NSE >= 0 ? 'text-success' : 'text-danger'}`}>
                {marketStats.NSE >= 0 ? '+' : ''}{marketStats.NSE}% Avg Upside
              </span>
            </div>
            <div className="progress bg-secondary" style={{ height: '12px' }}>
              <div
                className="progress-bar bg-success"
                role="progressbar"
                style={{ width: `${Math.min(Math.max((marketStats.NSE + 10) * 4, 15), 100)}%` }}
              />
            </div>
          </div>

          <div className="col-md-6">
            <div className="d-flex justify-content-between mb-1">
              <span className="fw-semibold text-light">🇺🇸 Global US Tech Markets (NASDAQ/NYSE)</span>
              <span className={`fw-bold ${marketStats.US >= 0 ? 'text-primary' : 'text-danger'}`}>
                {marketStats.US >= 0 ? '+' : ''}{marketStats.US}% Avg Upside
              </span>
            </div>
            <div className="progress bg-secondary" style={{ height: '12px' }}>
              <div
                className="progress-bar bg-primary"
                role="progressbar"
                style={{ width: `${Math.min(Math.max((marketStats.US + 10) * 4, 15), 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Watchlist Table with Market Switcher */}
      <div className="card bg-dark border-secondary p-4 shadow">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h4 className="fw-bold text-light m-0">Market Screener & Forecast Watchlist</h4>
          <div className="btn-group" role="group">
            <button
              type="button"
              className={`btn btn-sm ${market === 'NSE' ? 'btn-success' : 'btn-outline-secondary text-light'}`}
              onClick={() => {
                setLoading(true)
                setMarket('NSE')
              }}
            >
              🇰🇪 Kenyan NSE (KES)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${market === 'US' ? 'btn-primary' : 'btn-outline-secondary text-light'}`}
              onClick={() => {
                setLoading(true)
                setMarket('US')
              }}
            >
              🇺🇸 US Global (USD)
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4 text-muted">Loading market comparison data...</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-dark table-hover align-middle mb-0">
              <thead>
                <tr className="text-muted small text-uppercase">
                  <th>Ticker</th>
                  <th>Company</th>
                  <th>Market Cap</th>
                  <th>Price</th>
                  <th>30D Price Target</th>
                  <th>Upside / Downside</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((item) => (
                  <tr key={item.ticker}>
                    <td className="fw-bold text-primary">{item.ticker}</td>
                    <td>{item.company}</td>
                    <td className="text-muted">{formatMarketCap(item.market_cap, item.currency)}</td>
                    <td className="fw-semibold">{formatPrice(item.price, item.currency)}</td>
                    <td className="text-info fw-semibold">{formatPrice(item.price_target, item.currency)}</td>
                    <td>
                      <span className={`badge ${item.upside_downside >= 0 ? 'bg-success' : 'bg-danger'}`}>
                        {item.upside_downside >= 0 ? '+' : ''}{item.upside_downside}%
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => onSelectTicker(item.ticker)}
                      >
                        Analyze
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default StockScreener