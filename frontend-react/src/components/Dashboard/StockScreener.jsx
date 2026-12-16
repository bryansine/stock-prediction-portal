import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const StockScreener = ({ onSelectTicker, onWatchlistUpdated }) => {
  const [market, setMarket] = useState('NSE')
  const [stocks, setStocks] = useState([])
  const [marketStats, setMarketStats] = useState({ US: 0, NSE: 0 })
  const [loading, setLoading] = useState(true)
  const [switchingMarket, setSwitchingMarket] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSector, setSelectedSector] = useState('ALL')
  const [activeFilterPill, setActiveFilterPill] = useState('ALL')
  const [savingTicker, setSavingTicker] = useState(null)
  const [savedTickers, setSavedTickers] = useState({})

  // Load initial benchmark stats for both markets on mount
  useEffect(() => {
    let ignore = false

    Promise.all([
      axiosInstance.get('/screener/?market=NSE'),
      axiosInstance.get('/screener/?market=US'),
    ])
      .then(([nseRes, usRes]) => {
        if (!ignore) {
          setMarketStats({
            NSE: nseRes.data.average_upside ?? 0,
            US: usRes.data.average_upside ?? 0,
          })
          setStocks(nseRes.data.stocks || [])
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Error loading market screener:', err)
          setLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [])

  // Handle clicking between Kenyan NSE and Global US buttons with clear loading state
  const handleMarketSwitch = async (targetMarket) => {
    if (targetMarket === market && stocks.length > 0) return
    setMarket(targetMarket)
    setSelectedSector('ALL')
    setActiveFilterPill('ALL')
    setSearchQuery('')
    setSwitchingMarket(true)

    try {
      const res = await axiosInstance.get(`/screener/?market=${targetMarket}`)
      setStocks(res.data.stocks || [])
      setMarketStats((prev) => ({
        ...prev,
        [targetMarket]: res.data.average_upside ?? prev[targetMarket],
      }))
    } catch (err) {
      console.error(`Error fetching ${targetMarket} stocks:`, err)
    } finally {
      setSwitchingMarket(false)
    }
  }

  const handleSaveToWatchlist = async (item) => {
    setSavingTicker(item.ticker)
    try {
      await axiosInstance.post('/watchlist/', {
        symbol: item.ticker,
        name: item.company,
        asset_type: 'STOCK',
      })
      if (onWatchlistUpdated) {
        onWatchlistUpdated()
      }
      setSavedTickers((prev) => ({ ...prev, [item.ticker]: 'saved' }))
      setTimeout(() => {
        setSavedTickers((prev) => ({ ...prev, [item.ticker]: null }))
      }, 2000)
    } catch (err) {
      setSavedTickers((prev) => ({ ...prev, [item.ticker]: 'exists' }))
      setTimeout(() => {
        setSavedTickers((prev) => ({ ...prev, [item.ticker]: null }))
      }, 2000)
    } finally {
      setSavingTicker(null)
    }
  }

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

  const sectors = ['ALL', ...Array.from(new Set(stocks.map((s) => s.sector).filter(Boolean)))]

  const filteredStocks = stocks.filter((item) => {
    const matchesQuery =
      item.ticker.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.company.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesSector = selectedSector === 'ALL' || item.sector === selectedSector

    let matchesPill = true
    if (activeFilterPill === 'TOP_UPSIDE') {
      matchesPill = item.upside_downside >= 3.0
    } else if (activeFilterPill === 'BEARISH') {
      matchesPill = item.upside_downside < 0
    } else if (activeFilterPill === 'PENNY') {
      matchesPill = item.price <= (market === 'NSE' ? 20.0 : 15.0)
    } else if (activeFilterPill === 'STRONG_BUY') {
      matchesPill = item.consensus === 'Strong Buy'
    }

    return matchesQuery && matchesSector && matchesPill
  })

  const getConsensusBadgeClass = (signal) => {
    switch (signal) {
      case 'Strong Buy':
        return 'bg-success text-white'
      case 'Buy':
        return 'bg-success-subtle text-success border border-success-subtle'
      case 'Hold':
        return 'bg-warning text-dark fw-semibold'
        // return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
      case 'Sell':
        return 'bg-danger-subtle text-danger border border-danger-subtle'
      case 'Strong Sell':
        return 'bg-danger text-white'
      default:
        return 'bg-light text-secondary border'
    }
  }

  const isBusy = loading || switchingMarket

  return (
    <div className="mt-4">
      {/* Global vs Local Market Comparison Gauge */}
      <div className="card bg-white border-0 p-4 shadow-sm rounded-4 mb-4 text-dark">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <h5 className="fw-bold text-dark mb-1">Global vs. Local Market Momentum Gauge</h5>
            <small className="text-secondary">
              30-Day ML Projected Average Upside: Nairobi Securities Exchange (NSE) vs. US Equities
            </small>
          </div>
          <span className="badge bg-primary-subtle text-primary px-3 py-2">
            Investor Benchmark
          </span>
        </div>

        <div className="row g-4 align-items-center">
          <div className="col-md-6">
            <div className="d-flex justify-content-between mb-1">
              <span className="fw-semibold text-dark">🇰🇪 Nairobi Securities Exchange (NSE)</span>
              <span className={`fw-bold ${marketStats.NSE >= 0 ? 'text-success' : 'text-danger'}`}>
                {marketStats.NSE >= 0 ? '+' : ''}
                {marketStats.NSE}% Avg Upside
              </span>
            </div>
            <div className="progress bg-light border" style={{ height: '12px' }}>
              <div
                className="progress-bar bg-success"
                role="progressbar"
                style={{ width: `${Math.min(Math.max((marketStats.NSE + 10) * 4, 15), 100)}%` }}
              />
            </div>
          </div>

          <div className="col-md-6">
            <div className="d-flex justify-content-between mb-1">
              <span className="fw-semibold text-dark">🇺🇸 Global US Markets (NYSE / NASDAQ)</span>
              <span className={`fw-bold ${marketStats.US >= 0 ? 'text-primary' : 'text-danger'}`}>
                {marketStats.US >= 0 ? '+' : ''}
                {marketStats.US}% Avg Upside
              </span>
            </div>
            <div className="progress bg-light border" style={{ height: '12px' }}>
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
      <div className="card bg-white border-0 p-4 shadow-sm rounded-4 text-dark">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div className="d-flex align-items-center gap-2">
            <h4 className="fw-bold text-dark m-0">Market Screener &amp; Forecast Watchlist</h4>
            {!isBusy && (
              <span className="badge bg-light text-secondary border">
                {filteredStocks.length} of {stocks.length} Companies
              </span>
            )}
          </div>

          <div className="btn-group" role="group">
            <button
              type="button"
              disabled={isBusy}
              className={`btn btn-sm fw-semibold ${
                market === 'NSE' ? 'btn-success text-white' : 'btn-light border text-dark'
              }`}
              onClick={() => handleMarketSwitch('NSE')}
            >
              {switchingMarket && market === 'NSE' && (
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
              )}
              🇰🇪 Kenyan NSE (KES)
            </button>
            <button
              type="button"
              disabled={isBusy}
              className={`btn btn-sm fw-semibold ${
                market === 'US' ? 'btn-primary text-white' : 'btn-light border text-dark'
              }`}
              onClick={() => handleMarketSwitch('US')}
            >
              {switchingMarket && market === 'US' && (
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
              )}
              🇺🇸 US Global (USD)
            </button>
          </div>
        </div>

        {/* TradingView-style Quick Filter Pill Chips */}
        <div className="d-flex flex-wrap gap-2 mb-3 pb-3 border-bottom">
          {[
            { id: 'ALL', label: 'All Stocks' },
            { id: 'TOP_UPSIDE', label: '🚀 Top Upside (≥3%)' },
            { id: 'STRONG_BUY', label: '⭐ Strong Buy' },
            { id: 'BEARISH', label: '📉 Bearish / Pullback' },
            { id: 'PENNY', label: '💰 Value / Low Price' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                activeFilterPill === pill.id
                  ? 'btn-dark text-white'
                  : 'btn-light border text-dark'
              }`}
              onClick={() => setActiveFilterPill(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Search & Sector Filter Bar */}
        <div className="row g-2 mb-3">
          <div className="col-md-7">
            <input
              type="text"
              className="form-control form-control-sm bg-light text-dark border"
              placeholder={
                market === 'NSE'
                  ? 'Search all 58 NSE stocks by ticker or name (e.g. SCOM, KCB, FMLY, KPC)...'
                  : 'Search US stocks by ticker or name (e.g. AAPL, NVDA, JPM, Walmart)...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isBusy}
            />
          </div>
          <div className="col-md-5">
            <select
              className="form-select form-select-sm bg-light text-dark border"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              disabled={isBusy}
            >
              {sectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec === 'ALL' ? 'All Sectors' : sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading Indicator or Screener Table */}
        {isBusy ? (
          <div className="text-center py-5">
            <div
              className={`spinner-border ${market === 'NSE' ? 'text-success' : 'text-primary'} mb-3`}
              role="status"
              style={{ width: '2.5rem', height: '2.5rem' }}
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <div className="text-dark fw-semibold">
              {market === 'NSE'
                ? 'Loading all 58 Nairobi Securities Exchange (NSE) companies & ML targets...'
                : 'Fetching live US Global (NYSE/NASDAQ) equities & running ML forecasts...'}
            </div>
          </div>
        ) : (
          <div className="table-responsive" style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <table className="table table-hover align-middle mb-0">
              <thead className="sticky-top bg-light border-bottom">
                <tr className="text-secondary small text-uppercase">
                  <th>Ticker</th>
                  <th>Company</th>
                  <th>Sector</th>
                  <th>Market Cap</th>
                  <th>Price</th>
                  <th>30D Target</th>
                  <th>Upside</th>
                  <th>Consensus</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStocks.map((item) => {
                  const cleanTickerSymbol = item.ticker.replace('.NR', '').replace('.KE', '')
                  return (
                    <tr key={item.ticker}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle bg-light border d-flex align-items-center justify-content-center text-dark fw-bold small"
                            style={{ width: '32px', height: '32px', fontSize: '11px', flexShrink: 0 }}
                          >
                            {cleanTickerSymbol.slice(0, 3)}
                          </div>
                          <span className="fw-bold text-primary">{item.ticker}</span>
                        </div>
                      </td>
                      <td className="text-dark fw-medium">{item.company}</td>
                      <td>
                        <span className="badge bg-light border text-secondary">
                          {item.sector}
                        </span>
                      </td>
                      <td className="text-secondary">{formatMarketCap(item.market_cap, item.currency)}</td>
                      <td className="fw-semibold text-dark">{formatPrice(item.price, item.currency)}</td>
                      <td className="text-primary fw-semibold">
                        {formatPrice(item.price_target, item.currency)}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            item.upside_downside >= 0
                              ? 'bg-success-subtle text-success border border-success-subtle'
                              : 'bg-danger-subtle text-danger border border-danger-subtle'
                          }`}
                        >
                          {item.upside_downside >= 0 ? '+' : ''}
                          {item.upside_downside}%
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getConsensusBadgeClass(item.consensus)}`}>
                          {item.consensus || 'Hold'}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary fw-semibold"
                            onClick={() => {
                              onSelectTicker(item.ticker)
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                          >
                            Analyze
                          </button>
                          <button
                            className={`btn btn-sm ${
                              savedTickers[item.ticker] === 'saved'
                                ? 'btn-success text-white'
                                : savedTickers[item.ticker] === 'exists'
                                ? 'btn-secondary text-white'
                                : 'btn-outline-warning text-dark'
                            }`}
                            title="Save to Watchlist"
                            disabled={savingTicker === item.ticker}
                            onClick={() => handleSaveToWatchlist(item)}
                          >
                            {savingTicker === item.ticker
                              ? '...'
                              : savedTickers[item.ticker] === 'saved'
                              ? '✓'
                              : savedTickers[item.ticker] === 'exists'
                              ? '•'
                              : '⭐'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredStocks.length === 0 && (
                  <tr>
                    <td colSpan="9" className="text-center text-secondary py-4">
                      No companies match your search, sector, or quick-filter selection.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default StockScreener