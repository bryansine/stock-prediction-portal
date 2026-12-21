import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosInstance from '../../axiosInstance'
import FreshnessBadge from './FreshnessBadge'

const SCREENER_STALE_MS = 3 * 60 * 1000 // 3 minutes

const fetchMarketScreener = async (targetMarket) => {
  const res = await axiosInstance.get(`/screener/?market=${targetMarket}`)
  return res.data
}

const parseRetryAfterSeconds = (err) => {
  const retryAfterHeader = err?.response?.headers?.['retry-after']
  const parsedRetry = retryAfterHeader ? Number(retryAfterHeader) : NaN
  if (!Number.isNaN(parsedRetry) && parsedRetry > 0) {
    return Math.ceil(parsedRetry)
  }

  // Fallback: extract seconds from DRF throttle detail if Retry-After header is absent
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') {
    const match = detail.match(/(\d+)\s*seconds?/i)
    if (match) return Math.max(Number(match[1]), 1)
  }
  return 60
}

const StockScreener = ({ onSelectTicker, onWatchlistUpdated }) => {
  const [market, setMarket] = useState('NSE')
  const [now, setNow] = useState(() => Date.now())
  const [manualCooldownUntil, setManualCooldownUntil] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSector, setSelectedSector] = useState('ALL')
  const [activeFilterPill, setActiveFilterPill] = useState('ALL')
  const [savingTicker, setSavingTicker] = useState(null)
  const [savedTickers, setSavedTickers] = useState({})

  const prevCooldownRef = useRef(0)
  const autoRetryKeyRef = useRef('')

  const nseQuery = useQuery({
    queryKey: ['screener', 'NSE'],
    queryFn: () => fetchMarketScreener('NSE'),
    staleTime: SCREENER_STALE_MS,
  })

  const usQuery = useQuery({
    queryKey: ['screener', 'US'],
    queryFn: () => fetchMarketScreener('US'),
    staleTime: SCREENER_STALE_MS,
    enabled: market === 'US' || Boolean(nseQuery.data), // prioritizes NSE first on login
  })

  const activeQuery = market === 'NSE' ? nseQuery : usQuery
  const stocks = activeQuery.data?.stocks || []

  const activeError = activeQuery.error
  const isRateLimited = activeError?.response?.status === 429
  const retryAfterSec = isRateLimited ? parseRetryAfterSeconds(activeError) : 0

  const errorCooldownUntil = isRateLimited
    ? (activeQuery.errorUpdatedAt || now) + retryAfterSec * 1000
    : 0
  const effectiveCooldownUntil = Math.max(errorCooldownUntil, manualCooldownUntil)
  const cooldownSeconds = Math.max(Math.ceil((effectiveCooldownUntil - now) / 1000), 0)

  const rateLimitError =
    isRateLimited && cooldownSeconds > 0
      ? activeError?.userMessage ||
        `Screener rate limit reached. Please wait ~${retryAfterSec}s and try again.`
      : ''

  const nonRateLimitError =
    activeError && !isRateLimited
      ? activeError?.userMessage ||
        activeError?.response?.data?.detail ||
        'Unable to load market screener data right now.'
      : ''

  // Tick every second while cooling down
  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const id = setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => clearInterval(id)
  }, [cooldownSeconds])

  // Auto-refetch once when the cooldown transitions from > 0 back to 0
  useEffect(() => {
    const wasCoolingDown = prevCooldownRef.current > 0
    prevCooldownRef.current = cooldownSeconds

    const retryKey = `${market}:${activeQuery.errorUpdatedAt || 0}:${effectiveCooldownUntil}`
    if (
      wasCoolingDown &&
      cooldownSeconds === 0 &&
      isRateLimited &&
      !activeQuery.isFetching &&
      autoRetryKeyRef.current !== retryKey
    ) {
      autoRetryKeyRef.current = retryKey
      setManualCooldownUntil(0)
      activeQuery.refetch()
    }
  }, [
    cooldownSeconds,
    isRateLimited,
    market,
    effectiveCooldownUntil,
    activeQuery,
  ])

  const getGaugeMeta = (query, fallbackLabel) => {
    const avg = query.data?.average_upside
    if (typeof avg === 'number' && !Number.isNaN(avg)) {
      return {
        hasData: true,
        avg,
        text: `${avg >= 0 ? '+' : ''}${avg}% Avg Upside`,
        toneClass: avg >= 0 ? 'text-success' : 'text-danger',
        barWidth: `${Math.min(Math.max((avg + 10) * 4, 15), 100)}%`,
      }
    }
    if (query.error?.response?.status === 429) {
      return {
        hasData: false,
        avg: null,
        text: 'Rate-limited',
        toneClass: 'text-warning',
        barWidth: '0%',
      }
    }
    if (query.isFetching) {
      return {
        hasData: false,
        avg: null,
        text: 'Syncing...',
        toneClass: 'text-secondary',
        barWidth: '0%',
      }
    }
    return {
      hasData: false,
      avg: null,
      text: fallbackLabel,
      toneClass: 'text-secondary',
      barWidth: '0%',
    }
  }

  const nseGauge = getGaugeMeta(nseQuery, '— (Not synced)')
  const usGauge = {
    ...getGaugeMeta(usQuery, '— (Not synced)'),
    toneClass:
      typeof usQuery.data?.average_upside === 'number'
        ? usQuery.data.average_upside >= 0
          ? 'text-primary'
          : 'text-danger'
        : getGaugeMeta(usQuery, '— (Not synced)').toneClass,
  }

  const handleMarketSwitch = (targetMarket) => {
    if (targetMarket === market || cooldownSeconds > 0) return
    setMarket(targetMarket)
    setSelectedSector('ALL')
    setActiveFilterPill('ALL')
    setSearchQuery('')
  }

  const handleManualRefresh = async () => {
    if (cooldownSeconds > 0) return
    const result = await activeQuery.refetch()
    if (result.error?.response?.status === 429) {
      const seconds = parseRetryAfterSeconds(result.error)
      const currentTime = Date.now()
      setNow(currentTime)
      setManualCooldownUntil(currentTime + seconds * 1000)
    } else {
      setManualCooldownUntil(0)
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
    } catch {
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

  const formatPrice = (val, currency) =>
    currency === 'KES' ? `KES ${val.toFixed(2)}` : `$${val.toFixed(2)}`

  const sectors = [
    'ALL',
    ...Array.from(new Set(stocks.map((s) => s.sector).filter(Boolean))),
  ]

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
      case 'Sell':
        return 'bg-danger-subtle text-danger border border-danger-subtle'
      case 'Strong Sell':
        return 'bg-danger text-white'
      default:
        return 'bg-light text-secondary border'
    }
  }

  const isInitialLoading = activeQuery.isPending && !activeQuery.data
  const isMarketToggleDisabled = activeQuery.isFetching || cooldownSeconds > 0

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
              <span className="fw-semibold text-dark">Nairobi Securities Exchange (NSE)</span>
              <span className={`fw-bold ${nseGauge.toneClass}`}>{nseGauge.text}</span>
            </div>
            <div
              className={`progress bg-light border ${nseGauge.hasData ? '' : 'opacity-50'}`}
              style={{ height: '12px' }}
            >
              <div
                className="progress-bar bg-success"
                role="progressbar"
                style={{ width: nseGauge.barWidth }}
              />
            </div>
          </div>

          <div className="col-md-6">
            <div className="d-flex justify-content-between mb-1">
              <span className="fw-semibold text-dark">Global US Markets (NYSE / NASDAQ)</span>
              <span className={`fw-bold ${usGauge.toneClass}`}>{usGauge.text}</span>
            </div>
            <div
              className={`progress bg-light border ${usGauge.hasData ? '' : 'opacity-50'}`}
              style={{ height: '12px' }}
            >
              <div
                className="progress-bar bg-primary"
                role="progressbar"
                style={{ width: usGauge.barWidth }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Watchlist Table with Market Switcher */}
      <div className="card bg-white border-0 p-4 shadow-sm rounded-4 text-dark">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h4 className="fw-bold text-dark m-0">Market Screener &amp; Forecast Watchlist</h4>
            {!isInitialLoading && (
              <span className="badge rounded-pill bg-light text-secondary border px-3 py-2">
                {filteredStocks.length} of {stocks.length} Companies
              </span>
            )}
          </div>

          <div className="btn-group shadow-sm" role="group" aria-label="Market selector">
            <button
              type="button"
              disabled={isMarketToggleDisabled}
              className={`btn btn-sm px-3 py-2 fw-semibold text-nowrap ${
                market === 'NSE' ? 'btn-success text-white' : 'btn-white border text-dark'
              }`}
              onClick={() => handleMarketSwitch('NSE')}
            >
              Kenyan NSE (KES)
            </button>
            <button
              type="button"
              disabled={isMarketToggleDisabled}
              className={`btn btn-sm px-3 py-2 fw-semibold text-nowrap ${
                market === 'US' ? 'btn-primary text-white' : 'btn-white border text-dark'
              }`}
              onClick={() => handleMarketSwitch('US')}
            >
              US Global (USD)
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 bg-light border rounded-3 px-3 py-2 mb-3">
          <div className="small text-secondary">
            Showing{' '}
            <strong className="text-dark">
              {market === 'NSE' ? 'NSE (KES)' : 'US Equities (USD)'}
            </strong>{' '}
            30-day ML snapshot cache (3m TTL)
          </div>
          <FreshnessBadge
            updatedAt={activeQuery.dataUpdatedAt}
            isFetching={activeQuery.isFetching}
            cooldownSeconds={cooldownSeconds}
            onRefresh={handleManualRefresh}
          />
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3 pb-3 border-bottom">
          {[
            { id: 'ALL', label: 'All Stocks' },
            { id: 'TOP_UPSIDE', label: 'Top Upside (>=3%)' },
            { id: 'STRONG_BUY', label: 'Strong Buy' },
            { id: 'BEARISH', label: 'Bearish / Pullback' },
            { id: 'PENNY', label: 'Value / Low Price' },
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

        <div className="row g-2 mb-3">
          <div className="col-md-7">
            <input
              type="text"
              className="form-control form-control-sm bg-light text-dark border"
              placeholder={
                market === 'NSE'
                  ? 'Search NSE stocks by ticker or name (e.g. SCOM, KCB, EQTY)...'
                  : 'Search US stocks by ticker or name (e.g. AAPL, NVDA, JPM)...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isInitialLoading}
            />
          </div>
          <div className="col-md-5">
            <select
              className="form-select form-select-sm bg-light text-dark border"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              disabled={isInitialLoading}
            >
              {sectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec === 'ALL' ? 'All Sectors' : sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {rateLimitError && (
          <div className="alert alert-warning py-2 mb-3 d-flex justify-content-between align-items-center">
            <span>{rateLimitError}</span>
            <span className="badge bg-dark text-white ms-2">{cooldownSeconds}s</span>
          </div>
        )}

        {nonRateLimitError && (
          <div className="alert alert-danger py-2 mb-3 d-flex justify-content-between align-items-center">
            <span>{nonRateLimitError}</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger ms-2"
              onClick={handleManualRefresh}
            >
              Retry
            </button>
          </div>
        )}

        {isInitialLoading ? (
          <div className="text-center py-5">
            <div
              className={`spinner-border ${
                market === 'NSE' ? 'text-success' : 'text-primary'
              } mb-3`}
              role="status"
              style={{ width: '2.5rem', height: '2.5rem' }}
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <div className="text-dark fw-semibold">
              {market === 'NSE'
                ? 'Loading Nairobi Securities Exchange (NSE) companies & ML targets...'
                : 'Fetching US Global (NYSE/NASDAQ) equities & running ML forecasts...'}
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
                  <th className="text-nowrap">Actions</th>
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
                            style={{
                              width: '32px',
                              height: '32px',
                              fontSize: '11px',
                              flexShrink: 0,
                            }}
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
                      <td className="text-secondary">
                        {formatMarketCap(item.market_cap, item.currency)}
                      </td>
                      <td className="fw-semibold text-dark">
                        {formatPrice(item.price, item.currency)}
                      </td>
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
                        <div className="d-flex gap-2 flex-nowrap">
                          <button
                            className="btn btn-sm btn-outline-primary fw-semibold text-nowrap"
                            onClick={() => {
                              onSelectTicker(item.ticker)
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                          >
                            Analyze
                          </button>
                          <button
                            className={`btn btn-sm text-nowrap ${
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
                              ? 'OK'
                              : savedTickers[item.ticker] === 'exists'
                              ? '•'
                              : 'Save'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredStocks.length === 0 && (
                  <tr>
                    <td colSpan="9" className="text-center text-secondary py-4">
                      {isRateLimited && stocks.length === 0
                        ? 'Snapshot unavailable while rate-limit cooldown is active.'
                        : 'No companies match your search, sector, or quick-filter selection.'}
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