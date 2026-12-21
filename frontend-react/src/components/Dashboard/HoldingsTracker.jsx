import { useState, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosInstance from '../../axiosInstance'

const SCREENER_STALE_MS = 3 * 60 * 1000 // 3 minutes

const HoldingsTracker = ({ stockData, onSelectTicker, usdToKes = 130.39 }) => {
  const [holdings, setHoldings] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const [symbol, setSymbol] = useState('SCOM.NR')
  const [name, setName] = useState('')
  const [assetType, setAssetType] = useState('STOCK')
  const [currency, setCurrency] = useState('KES')
  const [quantity, setQuantity] = useState('')
  const [entryPrice, setEntryPrice] = useState('')
  const [notes, setNotes] = useState('')

  // Read-only subscriptions to existing screener caches (no extra network requests)
  const nseScreener = useQuery({
    queryKey: ['screener', 'NSE'],
    queryFn: async () => (await axiosInstance.get('/screener/?market=NSE')).data,
    staleTime: SCREENER_STALE_MS,
    enabled: false,
  })

  const usScreener = useQuery({
    queryKey: ['screener', 'US'],
    queryFn: async () => (await axiosInstance.get('/screener/?market=US')).data,
    staleTime: SCREENER_STALE_MS,
    enabled: false,
  })

  // Build reactive ticker -> { price, priceTarget, currency } map
  const screenerPriceMap = useMemo(() => {
    const map = {}
    const allStocks = [
      ...(nseScreener.data?.stocks || []),
      ...(usScreener.data?.stocks || []),
    ]
    allStocks.forEach((s) => {
      if (!s?.ticker) return
      map[s.ticker.toUpperCase()] = {
        price: Number(s.price),
        priceTarget: s.price_target !== undefined ? Number(s.price_target) : null,
        currency:
          s.currency ||
          (s.ticker.endsWith('.NR') || s.ticker.endsWith('.KE') ? 'KES' : 'USD'),
      }
    })
    return map
  }, [nseScreener.data, usScreener.data])

  useEffect(() => {
    let ignore = false

    const fetchInitial = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await axiosInstance.get('/holdings/')
        const data = Array.isArray(response.data) ? response.data : response.data.results || []
        if (!ignore) {
          setHoldings(data)
        }
      } catch (err) {
        console.error(err)
        if (!ignore) {
          setError(
            err.response?.data?.detail ||
              'Unable to load holdings. Make sure you are signed in and the /holdings/ endpoint is active.'
          )
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchInitial()
    return () => {
      ignore = true
    }
  }, [])

  const useActiveStockDefaults = () => {
    if (!stockData) return
    setSymbol(stockData.ticker)
    setName(stockData.company_name || stockData.ticker)
    setAssetType('STOCK')
    setCurrency(stockData.currency === 'USD' ? 'USD' : 'KES')
    if (stockData.current_price) {
      setEntryPrice(String(stockData.current_price))
    }
  }

  const handleAddHolding = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    setStatusMessage('')

    try {
      const payload = {
        symbol: symbol.trim().toUpperCase(),
        name: name.trim() || symbol.trim().toUpperCase(),
        asset_type: assetType,
        currency,
        quantity: Number(quantity),
        entry_price: Number(entryPrice),
        notes: notes.trim(),
      }
      const response = await axiosInstance.post('/holdings/', payload)
      setHoldings((prev) => [response.data, ...prev])
      setQuantity('')
      setNotes('')
      setStatusMessage(`Logged ${payload.symbol} position.`)
      setTimeout(() => setStatusMessage(''), 2500)
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.detail ||
          'Failed to save holding. Check quantity and entry price values.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteHolding = async (id) => {
    setError('')
    try {
      await axiosInstance.delete(`/holdings/${id}/`)
      setHoldings((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      console.error(err)
      setError('Failed to remove holding.')
    }
  }

  const formatMoney = (amount, curr) => {
    const num = Number(amount) || 0
    const formatted = Math.abs(num).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    const sign = num < 0 ? '-' : ''
    return curr === 'USD' ? `${sign}$${formatted}` : `${sign}KES ${formatted}`
  }

  // Enrich each holding with live/30D metrics & compute portfolio totals without mutating accumulators
  const { enrichedHoldings, totalsByCurrency, totalPortfolioValueKes, totalCostBasisKes } =
    useMemo(() => {
      const fxRate = Number(usdToKes) || 130.39
      const activeTickerUpper = stockData?.ticker ? stockData.ticker.toUpperCase() : ''

      const rows = holdings.map((item) => {
        const curr = item.currency || 'KES'
        const qty = Number(item.quantity) || 0
        const entry = Number(item.entry_price) || 0
        const costBasis = Number(item.cost_basis) || qty * entry
        const fxToKes = curr === 'USD' ? fxRate : 1

        const symbolKey = item.symbol ? item.symbol.toUpperCase() : ''
        const isActiveTicker = Boolean(activeTickerUpper && activeTickerUpper === symbolKey)
        const cachedQuote = item.asset_type === 'STOCK' ? screenerPriceMap[symbolKey] : null

        const livePrice =
          cachedQuote?.price && !Number.isNaN(cachedQuote.price)
            ? cachedQuote.price
            : isActiveTicker && stockData?.current_price
            ? Number(stockData.current_price)
            : null

        const targetPrice =
          cachedQuote?.priceTarget && !Number.isNaN(cachedQuote.priceTarget)
            ? cachedQuote.priceTarget
            : isActiveTicker && stockData?.predicted_price
            ? Number(stockData.predicted_price)
            : null

        const marketValue = livePrice !== null ? qty * livePrice : costBasis
        const livePnl = livePrice !== null ? marketValue - costBasis : null
        const livePnlPct =
          livePnl !== null && costBasis > 0 ? (livePnl / costBasis) * 100 : null

        const est30dPnl = targetPrice !== null ? qty * targetPrice - costBasis : null
        const est30dPnlPct =
          est30dPnl !== null && costBasis > 0 ? (est30dPnl / costBasis) * 100 : null

        return {
          ...item,
          curr,
          qty,
          entry,
          costBasis,
          fxToKes,
          marketValue,
          livePrice,
          livePnl,
          livePnlPct,
          est30dPnl,
          est30dPnlPct,
        }
      })

      const currencyTotals = rows.reduce((acc, r) => ({
        ...acc,
        [r.curr]: (acc[r.curr] || 0) + r.costBasis,
      }), {})

      const sumCostKes = rows.reduce((acc, r) => acc + r.costBasis * r.fxToKes, 0)
      const sumValueKes = rows.reduce((acc, r) => acc + r.marketValue * r.fxToKes, 0)

      return {
        enrichedHoldings: rows,
        totalsByCurrency: currencyTotals,
        totalPortfolioValueKes: sumValueKes,
        totalCostBasisKes: sumCostKes,
      }
    }, [holdings, screenerPriceMap, stockData, usdToKes])

  const totalUnrealizedKes = totalPortfolioValueKes - totalCostBasisKes
  const hasUsdHoldings = Boolean(totalsByCurrency.USD)

  return (
    <div className="card bg-white border-0 p-4 shadow-sm rounded-4 mb-4 text-dark">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold text-dark m-0">💼 Persistent Portfolio &amp; Holdings Tracker</h4>
          <small className="text-secondary">
            Log real or paper positions and compare live mark-to-market P/L against your active forecast
          </small>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {Object.entries(totalsByCurrency).map(([curr, total]) => (
            <span
              key={curr}
              className="badge bg-primary-subtle text-primary border border-primary-subtle fs-6 fw-semibold px-3 py-2"
            >
              {curr} Cost Basis: {formatMoney(total, curr)}
            </span>
          ))}
          {enrichedHoldings.length > 0 && hasUsdHoldings && (
            <span
              className={`badge border fs-6 fw-semibold px-3 py-2 ${
                totalUnrealizedKes >= 0
                  ? 'bg-success-subtle text-success border-success-subtle'
                  : 'bg-danger-subtle text-danger border-danger-subtle'
              }`}
              title={`Normalized at 1 USD = KES ${usdToKes}`}
            >
              Total Est. (KES): {formatMoney(totalPortfolioValueKes, 'KES')}
            </span>
          )}
        </div>
      </div>

      <form
        onSubmit={handleAddHolding}
        className="row g-2 bg-light p-3 rounded-3 mb-4 border"
      >
        <div className="col-12 d-flex flex-wrap justify-content-between align-items-center mb-1 gap-2">
          <span className="small fw-bold text-dark">Add New Position</span>
          {stockData && (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary bg-white fw-semibold"
              onClick={useActiveStockDefaults}
            >
              Fill from {stockData.ticker} ({formatMoney(stockData.current_price, stockData.currency)})
            </button>
          )}
        </div>

        <div className="col-md-2">
          <label className="form-label small text-secondary fw-semibold mb-1">Ticker / Fund</label>
          <input
            type="text"
            className="form-control bg-white text-dark border fw-semibold"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="SCOM.NR"
            required
          />
        </div>

        <div className="col-md-2">
          <label className="form-label small text-secondary fw-semibold mb-1">Asset Type</label>
          <select
            className="form-select bg-white text-dark border fw-semibold"
            value={assetType}
            onChange={(e) => setAssetType(e.target.value)}
          >
            <option value="STOCK">Stock</option>
            <option value="MMF">MMF</option>
          </select>
        </div>

        <div className="col-md-1">
          <label className="form-label small text-secondary fw-semibold mb-1">Curr.</label>
          <select
            className="form-select bg-white text-dark border fw-semibold"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option value="KES">KES</option>
            <option value="USD">USD</option>
          </select>
        </div>

        <div className="col-md-2">
          <label className="form-label small text-secondary fw-semibold mb-1">Shares / Units</label>
          <input
            type="number"
            step="any"
            min="0.0001"
            className="form-control bg-white text-dark border fw-semibold"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="e.g. 500"
            required
          />
        </div>

        <div className="col-md-2">
          <label className="form-label small text-secondary fw-semibold mb-1">Entry Price</label>
          <input
            type="number"
            step="any"
            min="0.0001"
            className="form-control bg-white text-dark border fw-semibold"
            value={entryPrice}
            onChange={(e) => setEntryPrice(e.target.value)}
            placeholder="e.g. 33.70"
            required
          />
        </div>

        <div className="col-md-3 d-flex align-items-end">
          <button type="submit" className="btn btn-success fw-semibold w-100" disabled={submitting}>
            {submitting ? 'Saving...' : '+ Log Position'}
          </button>
        </div>

        <div className="col-12">
          <input
            type="text"
            className="form-control form-control-sm bg-white text-dark border mt-1"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note (e.g., CDSC account #1042, long-term dividend sleeve, Etica monthly top-up)"
          />
        </div>
      </form>

      {statusMessage && <div className="alert alert-success py-2">{statusMessage}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      {loading ? (
        <p className="text-secondary mb-0">Loading your saved holdings...</p>
      ) : enrichedHoldings.length === 0 ? (
        <p className="text-secondary mb-0">
          No positions logged yet. Add a stock or Money Market Fund position above to persist it across sessions.
        </p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light border-bottom">
              <tr className="text-secondary small text-uppercase">
                <th>Asset</th>
                <th>Type</th>
                <th>Qty / Units</th>
                <th>Entry Price</th>
                <th>Cost Basis</th>
                <th>Live / 30D Est. P&amp;L</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {enrichedHoldings.map((item) => (
                <tr key={item.id}>
                  <td>
                    <button
                      type="button"
                      className="btn btn-link p-0 fw-bold text-primary text-decoration-none"
                      onClick={() => {
                        if (item.asset_type === 'STOCK' && onSelectTicker) {
                          onSelectTicker(item.symbol)
                        }
                      }}
                    >
                      {item.symbol}
                    </button>
                    {item.notes && <div className="small text-secondary">{item.notes}</div>}
                  </td>
                  <td>
                    <span className="badge bg-light border text-secondary">
                      {item.asset_type}
                    </span>
                  </td>
                  <td className="text-dark">
                    {item.qty.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                  </td>
                  <td className="text-dark">{formatMoney(item.entry, item.currency)}</td>
                  <td className="fw-semibold text-dark">
                    {formatMoney(item.costBasis, item.currency)}
                  </td>
                  <td>
                    {item.livePnl !== null ? (
                      <div className="small">
                        <div
                          className={`fw-bold ${
                            item.livePnl >= 0 ? 'text-success' : 'text-danger'
                          }`}
                        >
                          Live: {item.livePnl >= 0 ? '+' : ''}
                          {formatMoney(item.livePnl, item.currency)} (
                          {item.livePnlPct >= 0 ? '+' : ''}
                          {item.livePnlPct.toFixed(2)}%)
                        </div>
                        {item.est30dPnl !== null && (
                          <div className="text-secondary">
                            30D Est: {item.est30dPnl >= 0 ? '+' : ''}
                            {formatMoney(item.est30dPnl, item.currency)} (
                            {item.est30dPnlPct >= 0 ? '+' : ''}
                            {item.est30dPnlPct.toFixed(2)}%)
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-secondary small">
                        {item.asset_type === 'STOCK' ? 'Click ticker to compare' : 'Yield-bearing'}
                      </span>
                    )}
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger fw-semibold"
                      onClick={() => handleDeleteHolding(item.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default HoldingsTracker