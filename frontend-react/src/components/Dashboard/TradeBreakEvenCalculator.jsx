import { useState } from 'react'

const TradeBreakEvenCalculator = ({ stockData }) => {
  const [investmentAmount, setInvestmentAmount] = useState(50000)
  const [dividendYield, setDividendYield] = useState(5.0)

  if (!stockData) return null

  const isNSE = stockData.currency === 'KES'
  const currentPrice = Number(stockData.current_price) || 0
  const targetPrice = Number(stockData.price_target_30d) || currentPrice

  // Fee & Tax Structures:
  // NSE Kenya: 0.34% statutory levies (CMA/NSE/CDSC) + 1.76% brokerage (< KES 100k) or 1.50% (>= KES 100k)
  // US Equities: ~0.25% FX/spread friction assumption; 30% non-resident WHT on dividends
  const statutoryRate = isNSE ? 0.0034 : 0.0
  const brokerageRate = isNSE ? (investmentAmount >= 100000 ? 0.015 : 0.0176) : 0.0025
  const oneWayFeeRate = statutoryRate + brokerageRate

  // Entry math
  const entryFees = investmentAmount * oneWayFeeRate
  const netCapitalForShares = Math.max(investmentAmount - entryFees, 0)
  const sharesBought = currentPrice > 0 ? netCapitalForShares / currentPrice : 0

  // True break-even price required on exit so net proceeds === initial investmentAmount
  const breakEvenPrice =
    sharesBought > 0 ? investmentAmount / (sharesBought * (1 - oneWayFeeRate)) : currentPrice

  // Projected 30-day exit math
  const grossExitValue = sharesBought * targetPrice
  const exitFees = grossExitValue * oneWayFeeRate
  const netExitProceeds = grossExitValue - exitFees
  const netTradeProfit = netExitProceeds - investmentAmount
  const netTradeReturnPct =
    investmentAmount > 0 ? ((netTradeProfit / investmentAmount) * 100).toFixed(2) : '0.00'

  // Annual dividend estimate after withholding tax (5% resident WHT in Kenya, 30% non-resident for US)
  const dividendWhtRate = isNSE ? 0.05 : 0.30
  const grossAnnualDividend = netCapitalForShares * (dividendYield / 100)
  const netAnnualDividend = grossAnnualDividend * (1 - dividendWhtRate)

  const formatMoney = (val) => {
    const formatted = Math.abs(val).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    const sign = val < 0 ? '-' : ''
    return isNSE ? `${sign}KES ${formatted}` : `${sign}$${formatted}`
  }

  return (
    <div className="card bg-dark border-secondary p-4 shadow mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold text-light m-0">
            🧾 {isNSE ? 'NSE Net Trade & Dividend Break-Even Calculator' : 'US Trade Friction & Net Return Calculator'}
          </h4>
          <small className="text-muted">
            {isNSE
              ? 'Factors in CMA/NSE/CDSC statutory levies (0.34%), tiered brokerage, and 5% resident dividend WHT'
              : 'Factors in cross-border execution spread (0.25%) and 30% non-resident US dividend WHT'}
          </small>
        </div>
        <span className={`badge ${netTradeProfit >= 0 ? 'bg-success' : 'bg-warning text-dark'}`}>
          {netTradeProfit >= 0
            ? '✓ Clears Round-Trip Fee Hurdle'
            : '⚠ Fee Hurdle Not Cleared at 30D Target'}
        </span>
      </div>

      {/* Inputs Row */}
      <div className="row g-3 bg-black bg-opacity-25 p-3 rounded mb-3 border border-secondary">
        <div className="col-md-5">
          <label className="form-label small text-muted mb-1">
            Trade Capital ({stockData.currency})
          </label>
          <input
            type="number"
            min="100"
            step="1000"
            className="form-control bg-secondary text-light border-0"
            value={investmentAmount}
            onChange={(e) => setInvestmentAmount(Number(e.target.value) || 0)}
          />
          {isNSE && (
            <small className="text-info d-block mt-1">
              Active Fee Tier: <strong>{(oneWayFeeRate * 100).toFixed(2)}%</strong> per side (
              {investmentAmount >= 100000 ? 'Institutional/Large ≥100k' : 'Standard Retail <100k'})
            </small>
          )}
        </div>

        <div className="col-md-4">
          <label className="form-label small text-muted mb-1">
            Est. Annual Dividend Yield (%)
          </label>
          <input
            type="number"
            min="0"
            max="30"
            step="0.5"
            className="form-control bg-secondary text-light border-0"
            value={dividendYield}
            onChange={(e) => setDividendYield(Number(e.target.value) || 0)}
          />
          <small className="text-muted d-block mt-1">
            Net after {isNSE ? '5% KRA resident WHT' : '30% US WHT'}
          </small>
        </div>

        <div className="col-md-3 d-flex flex-column justify-content-center border-start border-secondary ps-md-3">
          <span className="text-muted small text-uppercase">Est. Shares Acquired</span>
          <h4 className="fw-bold text-light mb-0">
            {isNSE ? Math.floor(sharesBought).toLocaleString() : sharesBought.toFixed(4)}
          </h4>
          <small className="text-muted">
            @ {formatMoney(currentPrice)} / share
          </small>
        </div>
      </div>

      {/* Metrics Breakdown Cards */}
      <div className="row g-3 text-center">
        <div className="col-md-3">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary h-100">
            <span className="text-muted small text-uppercase">True Break-Even Price</span>
            <h4 className="fw-bold text-warning mt-1 mb-0">{formatMoney(breakEvenPrice)}</h4>
            <small className="text-muted">
              +{(((breakEvenPrice - currentPrice) / currentPrice) * 100).toFixed(2)}% needed to cover fees
            </small>
          </div>
        </div>

        <div className="col-md-3">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary h-100">
            <span className="text-muted small text-uppercase">Round-Trip Fees</span>
            <h4 className="fw-bold text-danger mt-1 mb-0">{formatMoney(entryFees + exitFees)}</h4>
            <small className="text-muted">
              Buy ({formatMoney(entryFees)}) + Sell ({formatMoney(exitFees)})
            </small>
          </div>
        </div>

        <div className="col-md-3">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary h-100">
            <span className="text-muted small text-uppercase">30D Net Take-Home P/L</span>
            <h4 className={`fw-bold mt-1 mb-0 ${netTradeProfit >= 0 ? 'text-success' : 'text-danger'}`}>
              {netTradeProfit >= 0 ? '+' : ''}
              {formatMoney(netTradeProfit)}
            </h4>
            <small className="text-muted">
              Net ROI: {Number(netTradeReturnPct) >= 0 ? '+' : ''}
              {netTradeReturnPct}% at {formatMoney(targetPrice)}
            </small>
          </div>
        </div>

        <div className="col-md-3">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary h-100">
            <span className="text-muted small text-uppercase">Net Annual Dividend</span>
            <h4 className="fw-bold text-info mt-1 mb-0">+{formatMoney(netAnnualDividend)}</h4>
            <small className="text-muted">
              {isNSE ? 'CGT Exempt on NSE capital gains' : 'Subject to local tax reporting'}
            </small>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TradeBreakEvenCalculator