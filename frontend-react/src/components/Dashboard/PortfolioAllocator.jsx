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

  const estimatedAnnualReturn = mmfAllocation * avgMmfNetYield + stockAllocation * stockUpside
  const blendedYieldPercent =
    capital > 0 ? ((estimatedAnnualReturn / capital) * 100).toFixed(2) : '0.00'

  return (
    <div className="card bg-white border-0 p-4 shadow-sm rounded-4 mb-4 text-dark">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold text-dark m-0">Core-Satellite Portfolio Allocator</h4>
          <small className="text-secondary">
            Allocate capital across guaranteed Kenyan MMFs (Core) and high-upside Equities (Satellite)
          </small>
        </div>
        <div className="btn-group mt-2 mt-md-0" role="group">
          <button
            type="button"
            className={`btn btn-sm fw-semibold ${
              strategy === 'CONSERVATIVE'
                ? 'btn-success text-white'
                : 'btn-light border text-dark'
            }`}
            onClick={() => setStrategy('CONSERVATIVE')}
          >
            Conservative
          </button>
          <button
            type="button"
            className={`btn btn-sm fw-semibold ${
              strategy === 'BALANCED'
                ? 'btn-primary text-white'
                : 'btn-light border text-dark'
            }`}
            onClick={() => setStrategy('BALANCED')}
          >
            Balanced
          </button>
          <button
            type="button"
            className={`btn btn-sm fw-semibold ${
              strategy === 'AGGRESSIVE'
                ? 'btn-warning text-dark'
                : 'btn-light border text-dark'
            }`}
            onClick={() => setStrategy('AGGRESSIVE')}
          >
            Aggressive
          </button>
        </div>
      </div>

      <div className="row g-3 align-items-end bg-light p-3 rounded-3 mb-3 border">
        <div className="col-md-5">
          <label className="form-label small text-secondary fw-semibold mb-1">
            Total Capital to Invest (KES)
          </label>
          <input
            type="number"
            min="1000"
            step="5000"
            className="form-control bg-white text-dark border fw-semibold"
            value={capital}
            onChange={(e) => setCapital(Number(e.target.value) || 0)}
          />
        </div>
        <div className="col-md-7">
          <div className="d-flex justify-content-between text-secondary small mb-1">
            <span>
              Strategy: <strong className="text-dark">{currentWeights.label}</strong>
            </span>
            <span>
              Blended Forecast:{' '}
              <strong
                className={Number(blendedYieldPercent) >= 0 ? 'text-success' : 'text-danger'}
              >
                {Number(blendedYieldPercent) >= 0 ? '+' : ''}
                {blendedYieldPercent}%
              </strong>
            </span>
          </div>
          <div className="progress bg-white border" style={{ height: '14px' }}>
            <div
              className="progress-bar bg-success fw-semibold"
              role="progressbar"
              style={{ width: `${currentWeights.mmf * 100}%`, fontSize: '11px' }}
              title={`MMF Core: ${currentWeights.mmf * 100}%`}
            >
              MMF ({Math.round(currentWeights.mmf * 100)}%)
            </div>
            <div
              className="progress-bar bg-primary fw-semibold"
              role="progressbar"
              style={{ width: `${currentWeights.stock * 100}%`, fontSize: '11px' }}
              title={`Equity Satellite: ${currentWeights.stock * 100}%`}
            >
              Equities ({Math.round(currentWeights.stock * 100)}%)
            </div>
          </div>
        </div>
      </div>

      <div className="row text-center g-3">
        <div className="col-md-4">
          <div className="p-3 bg-light rounded-3 border h-100">
            <span className="text-secondary small text-uppercase fw-semibold">
              MMF Core Allocation
            </span>
            <h4 className="fw-bold text-success mt-1 mb-1">
              KES {mmfAllocation.toLocaleString()}
            </h4>
            <small className="text-secondary">Earns ~9.5% net post-tax annual yield</small>
          </div>
        </div>
        <div className="col-md-4">
          <div className="p-3 bg-light rounded-3 border h-100">
            <span className="text-secondary small text-uppercase fw-semibold">
              Equity Satellite Allocation
            </span>
            <h4 className="fw-bold text-primary mt-1 mb-1">
              KES {stockAllocation.toLocaleString()}
            </h4>
            <small className="text-secondary">
              {stockData ? `Targeting ${stockData.ticker} 30D upside` : 'Targeting active stock upside'}
            </small>
          </div>
        </div>
        <div className="col-md-4">
          <div className="p-3 bg-light rounded-3 border h-100">
            <span className="text-secondary small text-uppercase fw-semibold">
              Est. Blended Return
            </span>
            <h4
              className={`fw-bold mt-1 mb-1 ${
                estimatedAnnualReturn >= 0 ? 'text-success' : 'text-danger'
              }`}
            >
              {estimatedAnnualReturn >= 0 ? '+' : ''}KES{' '}
              {Math.round(estimatedAnnualReturn).toLocaleString()}
            </h4>
            <small className="text-secondary">1-Yr MMF yield + 30D equity forecast</small>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PortfolioAllocator