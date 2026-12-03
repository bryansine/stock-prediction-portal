import { useState } from 'react'

const PortfolioAllocator = ({ stockData }) => {
  const [capital, setCapital] = useState(100000)
  const [strategy, setStrategy] = useState('BALANCED') // CONSERVATIVE, BALANCED, AGGRESSIVE

  // Strategy Weights: [MMF %, Equity %]
  const weights = {
    CONSERVATIVE: { mmf: 0.70, stock: 0.30, label: 'Conservative (70% MMF / 30% Equities)' },
    BALANCED: { mmf: 0.40, stock: 0.60, label: 'Balanced Growth (40% MMF / 60% Equities)' },
    AGGRESSIVE: { mmf: 0.10, stock: 0.90, label: 'Aggressive Alpha (10% MMF / 90% Equities)' },
  }

  const currentWeights = weights[strategy]
  const mmfAllocation = capital * currentWeights.mmf
  const stockAllocation = capital * currentWeights.stock

  // MMF net yield is annualized (~9.5%), while stock upside is the 30-day ML forecast (or 12% baseline)
  const avgMmfNetYield = 0.095
  const stockUpside = stockData ? stockData.upside_downside / 100 : 0.12

  const estimatedAnnualReturn = (mmfAllocation * avgMmfNetYield) + (stockAllocation * stockUpside)
  const blendedYieldPercent = capital > 0 ? ((estimatedAnnualReturn / capital) * 100).toFixed(2) : '0.00'

  return (
    <div className="card bg-dark border-secondary p-4 shadow mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold text-light m-0">💼 Core-Satellite Portfolio Allocator</h4>
          <small className="text-muted">
            Allocate capital across guaranteed Kenyan MMFs (Core) and high-upside Equities (Satellite)
          </small>
        </div>
        <div className="btn-group mt-2 mt-md-0" role="group">
          <button
            type="button"
            className={`btn btn-sm ${strategy === 'CONSERVATIVE' ? 'btn-success' : 'btn-outline-secondary text-light'}`}
            onClick={() => setStrategy('CONSERVATIVE')}
          >
            Conservative
          </button>
          <button
            type="button"
            className={`btn btn-sm ${strategy === 'BALANCED' ? 'btn-primary' : 'btn-outline-secondary text-light'}`}
            onClick={() => setStrategy('BALANCED')}
          >
            Balanced
          </button>
          <button
            type="button"
            className={`btn btn-sm ${strategy === 'AGGRESSIVE' ? 'btn-warning text-dark' : 'btn-outline-secondary text-light'}`}
            onClick={() => setStrategy('AGGRESSIVE')}
          >
            Aggressive
          </button>
        </div>
      </div>

      <div className="row g-3 align-items-end bg-black bg-opacity-25 p-3 rounded mb-3 border border-secondary">
        <div className="col-md-5">
          <label className="form-label small text-muted mb-1">Total Capital to Invest (KES)</label>
          <input
            type="number"
            min="1000"
            step="5000"
            className="form-control bg-secondary text-light border-0"
            value={capital}
            onChange={(e) => setCapital(Number(e.target.value) || 0)}
          />
        </div>
        <div className="col-md-7">
          <div className="d-flex justify-content-between text-muted small mb-1">
            <span>Strategy: <strong className="text-light">{currentWeights.label}</strong></span>
            <span>
              Blended Forecast:{' '}
              <strong className={Number(blendedYieldPercent) >= 0 ? 'text-success' : 'text-danger'}>
                {Number(blendedYieldPercent) >= 0 ? '+' : ''}
                {blendedYieldPercent}%
              </strong>
            </span>
          </div>
          <div className="progress" style={{ height: '12px' }}>
            <div
              className="progress-bar bg-success"
              role="progressbar"
              style={{ width: `${currentWeights.mmf * 100}%` }}
              title={`MMF Core: ${currentWeights.mmf * 100}%`}
            >
              MMF ({Math.round(currentWeights.mmf * 100)}%)
            </div>
            <div
              className="progress-bar bg-primary"
              role="progressbar"
              style={{ width: `${currentWeights.stock * 100}%` }}
              title={`Equity Satellite: ${currentWeights.stock * 100}%`}
            >
              Equities ({Math.round(currentWeights.stock * 100)}%)
            </div>
          </div>
        </div>
      </div>

      <div className="row text-center">
        <div className="col-md-4 mb-2">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary">
            <span className="text-muted small text-uppercase">MMF Core Allocation</span>
            <h4 className="fw-bold text-success mt-1 mb-0">KES {mmfAllocation.toLocaleString()}</h4>
            <small className="text-muted">Earns ~9.5% net post-tax annual yield</small>
          </div>
        </div>
        <div className="col-md-4 mb-2">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary">
            <span className="text-muted small text-uppercase">Equity Satellite Allocation</span>
            <h4 className="fw-bold text-primary mt-1 mb-0">KES {stockAllocation.toLocaleString()}</h4>
            <small className="text-muted">
              {stockData ? `Targeting ${stockData.ticker} 30D upside` : 'Targeting active stock upside'}
            </small>
          </div>
        </div>
        <div className="col-md-4 mb-2">
          <div className="p-3 bg-black bg-opacity-50 rounded border border-secondary">
            <span className="text-muted small text-uppercase">Est. Blended Return</span>
            <h4 className={`fw-bold mt-1 mb-0 ${estimatedAnnualReturn >= 0 ? 'text-info' : 'text-danger'}`}>
              {estimatedAnnualReturn >= 0 ? '+' : ''}KES {Math.round(estimatedAnnualReturn).toLocaleString()}
            </h4>
            <small className="text-muted">1-Yr MMF yield + 30D equity forecast</small>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PortfolioAllocator