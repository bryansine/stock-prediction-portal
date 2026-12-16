import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const FALLBACK_MMFS = [
  { id: 'genafrica-kes', name: 'GenAfrica MMF', grossYield: 11.50, currency: 'KES' },
  { id: 'cytonn-kes', name: 'Cytonn MMF', grossYield: 11.00, currency: 'KES' },
  { id: 'faulu-kes', name: 'Faulu MMF', grossYield: 10.90, currency: 'KES' },
  { id: 'etica-kes', name: 'Etica MMF', grossYield: 10.40, currency: 'KES' },
  { id: 'etica-usd', name: 'Etica USD MMF', grossYield: 6.44, currency: 'USD' },
]

const normalizeMmfList = (rawData) => {
  const list = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawData?.results)
    ? rawData.results
    : Array.isArray(rawData?.mmfs)
    ? rawData.mmfs
    : []

  return list
    .map((item, idx) => {
      const name = item.name || item.fund_name || `MMF ${idx + 1}`
      const currency = (item.currency || 'KES').toUpperCase()
      const grossYield = Number(
        item.gross_yield ?? item.grossYield ?? item.yield_rate ?? item.annual_yield ?? 0
      )
      const id =
        item.id ||
        item.slug ||
        `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${currency.toLowerCase()}`

      return { id, name, grossYield, currency }
    })
    .filter((item) => item.grossYield > 0)
}

const MmfEquityComparator = ({ stockData }) => {
  const [capital, setCapital] = useState(50000)
  const [mmfList, setMmfList] = useState(FALLBACK_MMFS)
  const [selectedMmfId, setSelectedMmfId] = useState('')

  useEffect(() => {
    axiosInstance
      .get('/mmfs/')
      .then((res) => {
        const normalized = normalizeMmfList(res.data)
        if (normalized.length > 0) {
          setMmfList(normalized)
        }
      })
      .catch((err) => {
        console.error('Failed to sync MMF rates for comparator:', err)
      })
  }, [])

  if (!stockData) return null

  const activeCurrency = (stockData.currency || 'KES').toUpperCase()
  const isNSE = activeCurrency === 'KES'
  const currentPrice = Number(stockData.current_price) || 0
  const targetPrice = Number(stockData.price_target_30d) || currentPrice

  // Filter MMFs matching the active stock currency (fallback to full list if none match)
  const currencyMatchedMmfs = mmfList.filter((m) => m.currency === activeCurrency)
  const availableMmfs = currencyMatchedMmfs.length > 0 ? currencyMatchedMmfs : mmfList

  const activeMmf =
    availableMmfs.find((m) => String(m.id) === String(selectedMmfId)) || availableMmfs[0]

  // 1. Equity 30-Day Net Return Math (after entry/exit fees)
  const statutoryRate = isNSE ? 0.0034 : 0.0
  const brokerageRate = isNSE ? (capital >= 100000 ? 0.015 : 0.0176) : 0.0025
  const oneWayFeeRate = statutoryRate + brokerageRate

  const entryFees = capital * oneWayFeeRate
  const netCapitalForShares = Math.max(capital - entryFees, 0)
  const sharesBought = currentPrice > 0 ? netCapitalForShares / currentPrice : 0
  const grossExitValue = sharesBought * targetPrice
  const exitFees = grossExitValue * oneWayFeeRate
  const equityNetProfit = grossExitValue - exitFees - capital
  const equityNetRoiPct = capital > 0 ? (equityNetProfit / capital) * 100 : 0

  // 2. MMF 30-Day Net Return Math (Gross Annual Yield * (1 - 15% WHT) * (30 / 365))
  const mmfNetAnnualPct = activeMmf.grossYield * 0.85
  const mmf30DayNetProfit = capital * (mmfNetAnnualPct / 100) * (30 / 365)
  const mmf30DayNetRoiPct = capital > 0 ? (mmf30DayNetProfit / capital) * 100 : 0

  // 3. Opportunity Cost Spread
  const netSpread = equityNetProfit - mmf30DayNetProfit
  const equityWins = netSpread > 0

  const formatMoney = (val) => {
    const formatted = Math.abs(val).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    const sign = val < 0 ? '-' : ''
    return isNSE ? `${sign}KES ${formatted}` : `${sign}$${formatted}`
  }

  return (
    <div className="card bg-white border-0 p-4 shadow-sm rounded-4 mb-4 text-dark">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold text-dark m-0">
            ⚖️ MMF vs. Equity 30-Day Opportunity-Cost Comparator
          </h4>
          <small className="text-secondary">
            Compares {stockData.ticker} net 30D ML profit (after brokerage/levies) against a CMA-licensed MMF (after 15% WHT)
          </small>
        </div>
        <span
          className={`badge rounded-pill px-3 py-2 ${
            equityWins
              ? 'bg-success-subtle text-success border border-success-subtle'
              : 'bg-primary-subtle text-primary border border-primary-subtle'
          }`}
        >
          {equityWins
            ? `🚀 ${stockData.ticker} Beats MMF by +${formatMoney(netSpread)}`
            : `🛡️ MMF Safer — Beats Stock by +${formatMoney(Math.abs(netSpread))}`}
        </span>
      </div>

      {/* Controls */}
      <div className="row g-3 bg-light p-3 rounded-3 mb-3 border">
        <div className="col-md-5">
          <label className="form-label small text-secondary fw-semibold mb-1">
            Capital to Compare ({activeCurrency})
          </label>
          <input
            type="number"
            min="100"
            step="1000"
            className="form-control bg-white text-dark border fw-semibold"
            value={capital}
            onChange={(e) => setCapital(Number(e.target.value) || 0)}
          />
        </div>

        <div className="col-md-7">
          <label className="form-label small text-secondary fw-semibold mb-1">
            Benchmark CMA-Licensed Money Market Fund ({activeCurrency})
          </label>
          <select
            className="form-select bg-white text-dark border fw-semibold"
            value={activeMmf.id}
            onChange={(e) => setSelectedMmfId(e.target.value)}
          >
            {availableMmfs.map((mmf) => (
              <option key={mmf.id} value={mmf.id}>
                {mmf.name} — {mmf.grossYield.toFixed(2)}% Gross ({(mmf.grossYield * 0.85).toFixed(2)}% Net p.a.)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Head-to-Head Comparison Cards */}
      <div className="row g-3">
        {/* Equity Side */}
        <div className="col-md-6">
          <div
            className={`p-3 rounded-3 border h-100 ${
              equityWins
                ? 'bg-success-subtle border-success'
                : 'bg-light border'
            }`}
          >
            <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
              <span className="fw-bold text-dark">📈 {stockData.ticker} (30D ML Forecast)</span>
              <span className="badge bg-white text-secondary border">Higher Risk • T+3 Settlement</span>
            </div>
            <h3
              className={`fw-bold mb-1 ${
                equityNetProfit >= 0 ? 'text-success' : 'text-danger'
              }`}
            >
              {equityNetProfit >= 0 ? '+' : ''}
              {formatMoney(equityNetProfit)}
            </h3>
            <div className="small text-secondary">
              30-Day Net ROI:{' '}
              <strong className="text-dark">
                {equityNetRoiPct >= 0 ? '+' : ''}
                {equityNetRoiPct.toFixed(2)}%
              </strong>{' '}
              (after {formatMoney(entryFees + exitFees)} round-trip fees)
            </div>
          </div>
        </div>

        {/* MMF Side */}
        <div className="col-md-6">
          <div
            className={`p-3 rounded-3 border h-100 ${
              !equityWins
                ? 'bg-primary-subtle border-primary'
                : 'bg-light border'
            }`}
          >
            <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
              <span className="fw-bold text-dark">🏦 {activeMmf.name}</span>
              <span className="badge bg-white text-secondary border">Capital Preserved • T+1 Liquidity</span>
            </div>
            <h3 className="fw-bold text-primary mb-1">+{formatMoney(mmf30DayNetProfit)}</h3>
            <div className="small text-secondary">
              30-Day Net ROI:{' '}
              <strong className="text-dark">+{mmf30DayNetRoiPct.toFixed(2)}%</strong> (
              {mmfNetAnnualPct.toFixed(2)}% net annual yield after 15% WHT)
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MmfEquityComparator