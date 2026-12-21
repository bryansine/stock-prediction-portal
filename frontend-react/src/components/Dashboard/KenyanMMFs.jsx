import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosInstance from '../../axiosInstance'
import FreshnessBadge from './FreshnessBadge'

const MMF_STALE_MS = 20 * 60 * 1000 // 20 minutes

const fetchMMFs = async () => {
  const res = await axiosInstance.get('/mmfs/')
  return res.data
}

const parseRetryAfterSeconds = (err) => {
  const retryAfter = err?.response?.headers?.['retry-after']
  const parsed = retryAfter ? Number(retryAfter) : NaN
  return !Number.isNaN(parsed) && parsed > 0 ? Math.ceil(parsed) : 60
}

const KenyanMMFs = ({ onWatchlistUpdated }) => {
  const [currencyTab, setCurrencyTab] = useState('KES')
  const [searchTerm, setSearchTerm] = useState('')
  const [lowMinOnly, setLowMinOnly] = useState(false)
  const [investmentAmount, setInvestmentAmount] = useState(50000)
  const [now, setNow] = useState(() => Date.now())
  const [manualCooldownUntil, setManualCooldownUntil] = useState(0)
  const [savingFund, setSavingFund] = useState(null)
  const [savedFunds, setSavedFunds] = useState({})

  const mmfQuery = useQuery({
    queryKey: ['mmfs', 'all'],
    queryFn: fetchMMFs,
    staleTime: MMF_STALE_MS,
  })

  const isRateLimited = mmfQuery.error?.response?.status === 429
  const retryAfterSec = isRateLimited ? parseRetryAfterSeconds(mmfQuery.error) : 0

  const errorCooldownUntil = isRateLimited
    ? (mmfQuery.errorUpdatedAt || now) + retryAfterSec * 1000
    : 0
  const effectiveCooldownUntil = Math.max(errorCooldownUntil, manualCooldownUntil)
  const cooldownSeconds = Math.max(Math.ceil((effectiveCooldownUntil - now) / 1000), 0)

  const rateLimitNotice =
    isRateLimited && cooldownSeconds > 0
      ? mmfQuery.error?.userMessage ||
        `MMF rate limit reached. Please wait ~${retryAfterSec}s and try again.`
      : ''

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const id = setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => clearInterval(id)
  }, [cooldownSeconds])

  const handleManualRefresh = async () => {
    if (cooldownSeconds > 0) return
    const result = await mmfQuery.refetch()
    if (result.error?.response?.status === 429) {
      const seconds = parseRetryAfterSeconds(result.error)
      const currentTime = Date.now()
      setNow(currentTime)
      setManualCooldownUntil(currentTime + seconds * 1000)
    }
  }

  const handleSaveFund = async (item) => {
    setSavingFund(item.fund)
    try {
      await axiosInstance.post('/watchlist/', {
        symbol: item.fund,
        name: item.manager,
        asset_type: 'MMF',
      })
      if (onWatchlistUpdated) {
        onWatchlistUpdated()
      }
      setSavedFunds((prev) => ({ ...prev, [item.fund]: 'saved' }))
      setTimeout(() => {
        setSavedFunds((prev) => ({ ...prev, [item.fund]: null }))
      }, 2000)
    } catch {
      setSavedFunds((prev) => ({ ...prev, [item.fund]: 'exists' }))
      setTimeout(() => {
        setSavedFunds((prev) => ({ ...prev, [item.fund]: null }))
      }, 2000)
    } finally {
      setSavingFund(null)
    }
  }

  const data = mmfQuery.data
  const loading = mmfQuery.isPending && !data

  const rawFunds = data
    ? currencyTab === 'KES'
      ? data.kes_funds
      : data.usd_funds
    : []

  const filteredFunds = rawFunds.filter((item) => {
    const matchesSearch =
      item.fund.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.manager.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesMin =
      !lowMinOnly ||
      (currencyTab === 'KES' ? item.min_investment <= 1000 : item.min_investment <= 100)
    return matchesSearch && matchesMin
  })

  return (
    <div id="kenyan-mmfs-section" className="mt-5">
      <div className="card bg-white border-0 p-4 shadow-sm rounded-4 text-dark">
        {/* Header & Currency Switcher */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <h4 className="fw-bold text-dark m-0">
                Kenyan Money Market Funds (CMA Licensed)
              </h4>
              <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1">
                {data
                  ? `${data.total_kes_funds} KES • ${data.total_usd_funds} USD Funds`
                  : 'Loading...'}
              </span>
              <FreshnessBadge
                updatedAt={mmfQuery.dataUpdatedAt}
                isFetching={mmfQuery.isFetching}
                cooldownSeconds={cooldownSeconds}
                onRefresh={handleManualRefresh}
              />
            </div>
            <small className="text-secondary">
              Compare low-risk daily yield funds against NSE &amp; US equity volatility (Net returns reflect 15% Withholding Tax)
            </small>
          </div>

          <div className="btn-group" role="group">
            <button
              type="button"
              className={`btn btn-sm fw-semibold ${
                currencyTab === 'KES' ? 'btn-success text-white' : 'btn-light border text-dark'
              }`}
              onClick={() => {
                setCurrencyTab('KES')
                setInvestmentAmount(50000)
              }}
            >
              Shilling MMFs ({data?.total_kes_funds ?? 34})
            </button>
            <button
              type="button"
              className={`btn btn-sm fw-semibold ${
                currencyTab === 'USD' ? 'btn-primary text-white' : 'btn-light border text-dark'
              }`}
              onClick={() => {
                setCurrencyTab('USD')
                setInvestmentAmount(1000)
              }}
            >
              Dollar MMFs ({data?.total_usd_funds ?? 9})
            </button>
          </div>
        </div>

        {/* Interactive Yield Simulator & Filters */}
        <div className="row g-3 align-items-end bg-light p-3 rounded-3 mb-4 border">
          <div className="col-md-4">
            <label className="form-label small text-secondary fw-semibold mb-1">
              Simulate Investment ({currencyTab})
            </label>
            <input
              type="number"
              min="100"
              className="form-control form-control-sm bg-white text-dark border fw-semibold"
              value={investmentAmount}
              onChange={(e) => setInvestmentAmount(Number(e.target.value) || 0)}
            />
          </div>

          <div className="col-md-5">
            <label className="form-label small text-secondary fw-semibold mb-1">
              Search Fund or Asset Manager
            </label>
            <input
              type="text"
              className="form-control form-control-sm bg-white text-dark border"
              placeholder="e.g. Kuza, Etica, Sanlam, CIC, Ziidi, Mali..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="col-md-3">
            <div className="form-check form-switch pb-1">
              <input
                className="form-check-input"
                type="checkbox"
                id="lowMinFilter"
                checked={lowMinOnly}
                onChange={(e) => setLowMinOnly(e.target.checked)}
              />
              <label
                className="form-check-label small fw-semibold text-dark"
                htmlFor="lowMinFilter"
              >
                Beginner Friendly ({currencyTab === 'KES' ? '<= KES 1,000' : '<= $100'})
              </label>
            </div>
          </div>
        </div>

        {rateLimitNotice && (
          <div className="alert alert-warning py-2 mb-3 d-flex justify-content-between align-items-center">
            <span>{rateLimitNotice}</span>
            <span className="badge bg-dark text-white ms-2">{cooldownSeconds}s</span>
          </div>
        )}

        {!data && !loading && cooldownSeconds === 0 && (
          <div className="d-flex justify-content-between align-items-center alert alert-light border py-2 mb-3">
            <span className="small text-secondary">Money market funds did not load.</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary fw-semibold"
              onClick={handleManualRefresh}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-4 text-secondary">
            Loading all Kenyan Money Market Funds...
          </div>
        ) : (
          <div className="table-responsive" style={{ maxHeight: '480px', overflowY: 'auto' }}>
            <table className="table table-hover align-middle mb-0">
              <thead className="sticky-top bg-light border-bottom">
                <tr className="text-secondary small text-uppercase">
                  <th>#</th>
                  <th>Fund Name</th>
                  <th>Fund Manager</th>
                  <th className="text-nowrap">Gross Yield</th>
                  <th className="text-nowrap">Net Yield (After 15% Tax)</th>
                  <th className="text-nowrap">Est. 1-Yr Net Earnings</th>
                  <th className="text-nowrap">Min. Deposit</th>
                  <th className="text-nowrap" style={{ minWidth: '140px' }}>
                    Liquidity
                  </th>
                  <th className="text-nowrap text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredFunds.map((item) => {
                  const estEarnings = ((investmentAmount * item.net_yield) / 100).toLocaleString(
                    undefined,
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }
                  )
                  return (
                    <tr key={item.fund}>
                      <td className="text-secondary fw-bold">{item.rank}</td>
                      <td className="fw-bold text-primary text-nowrap">{item.fund}</td>
                      <td className="text-dark fw-medium">{item.manager}</td>
                      <td className="fw-semibold text-dark text-nowrap">
                        {item.gross_yield.toFixed(2)}%
                      </td>
                      <td>
                        <span className="badge bg-success-subtle text-success border border-success-subtle">
                          {item.net_yield.toFixed(2)}%
                        </span>
                      </td>
                      <td className="fw-bold text-success text-nowrap">
                        +{currencyTab} {estEarnings}
                      </td>
                      <td className="text-secondary text-nowrap">
                        {currencyTab} {item.min_investment.toLocaleString()}
                      </td>
                      <td className="small text-secondary text-nowrap pe-3">
                        {item.withdrawal || 'N/A'}
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          className={`btn btn-sm text-nowrap ${
                            savedFunds[item.fund] === 'saved'
                              ? 'btn-success text-white'
                              : savedFunds[item.fund] === 'exists'
                              ? 'btn-secondary text-white'
                              : 'btn-outline-warning text-dark'
                          }`}
                          title="Save Fund to Watchlist"
                          disabled={savingFund === item.fund}
                          onClick={() => handleSaveFund(item)}
                        >
                          {savingFund === item.fund
                            ? '...'
                            : savedFunds[item.fund] === 'saved'
                            ? 'OK'
                            : savedFunds[item.fund] === 'exists'
                            ? '•'
                            : 'Save'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {filteredFunds.length === 0 && (
                  <tr>
                    <td colSpan="9" className="text-center text-secondary py-4">
                      No Money Market Funds match your current search filter.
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

export default KenyanMMFs