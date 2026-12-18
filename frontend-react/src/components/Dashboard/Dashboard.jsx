import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'
import StockScreener from './StockScreener'
import KenyanMMFs from './KenyanMMFs'
import Watchlist from './Watchlist'
import FxTickerBar from './FxTickerBar'
import PortfolioAllocator from './PortfolioAllocator'
import TradeBreakEvenCalculator from './TradeBreakEvenCalculator'
import MmfEquityComparator from './MmfEquityComparator'
import HoldingsTracker from './HoldingsTracker'
import DividendCalendar from './DividendCalendar'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const SECTION_LINKS = [
  { id: 'section-chart', label: '📈 Forecast Chart' },
  { id: 'section-allocator', label: '🧩 Portfolio Allocator' },
  { id: 'section-breakeven', label: '🧮 Break-Even Calc' },
  { id: 'section-comparator', label: '⚖️ MMF vs. Equity' },
  { id: 'section-holdings', label: '💼 Holdings' },
  { id: 'section-dividends', label: '📅 Dividends' },
  { id: 'section-screener', label: '🔎 Screener' },
  { id: 'section-mmfs', label: '🏦 Kenyan MMFs' },
]

const Dashboard = () => {
  const [ticker, setTicker] = useState('SCOM.NR')
  const [stockData, setStockData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rateLimitNotice, setRateLimitNotice] = useState('')
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const [watchlistRefresh, setWatchlistRefresh] = useState(0)
  const [saveStatus, setSaveStatus] = useState('')
  const [activeSection, setActiveSection] = useState('section-chart')

useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = setTimeout(() => {
      setCooldownSeconds((prev) => {
        const next = Math.max(prev - 1, 0)
        if (next === 0) {
          setRateLimitNotice('')
        }
        return next
      })
    }, 1000)
    return () => clearTimeout(timer)
  }, [cooldownSeconds])

  const applyRequestError = (err, fallbackMessage) => {
    if (err?.response?.status === 429) {
      const retryAfterHeader = err.response.headers?.['retry-after']
      const parsedRetry = retryAfterHeader ? Number(retryAfterHeader) : NaN
      const seconds =
        !Number.isNaN(parsedRetry) && parsedRetry > 0 ? Math.ceil(parsedRetry) : 60
      setCooldownSeconds(seconds)
      setRateLimitNotice(
        err.userMessage ||
          `Forecast rate limit reached. Please wait ~${seconds}s before requesting another ticker.`
      )
      setError('')
      return
    }

    setRateLimitNotice('')
    setError(err?.response?.data?.error || fallbackMessage)
  }

  const fetchStockData = async (targetTicker, shouldScroll = false) => {
    const symbolToFetch = (targetTicker || ticker).trim().toUpperCase()
    if (!symbolToFetch) return

    setTicker(symbolToFetch)
    setLoading(true)
    setError('')
    setRateLimitNotice('')

    if (shouldScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    try {
      const response = await axiosInstance.post('/predict/', {
        ticker: symbolToFetch,
      })
      setStockData(response.data)
      setTicker(response.data.ticker || symbolToFetch)
    } catch (err) {
      console.error(err)
      applyRequestError(
        err,
        'Failed to fetch stock data. Check that Django is running.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false

    axiosInstance
      .post('/predict/', { ticker: 'SCOM.NR' })
      .then((response) => {
        if (!ignore) {
          setStockData(response.data)
          setTicker(response.data.ticker || 'SCOM.NR')
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err)
          applyRequestError(
            err,
            'Failed to fetch stock data. Check that Django is running.'
          )
          setLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchStockData(ticker, false)
  }

  const saveCurrentToWatchlist = async () => {
    if (!stockData) return
    setSaveStatus('saving')
    try {
      await axiosInstance.post('/watchlist/', {
        symbol: stockData.ticker,
        name: stockData.company_name || stockData.ticker,
        asset_type: 'STOCK',
      })
      setWatchlistRefresh((prev) => prev + 1)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus(''), 2000)
    } catch (err) {
      console.error(err)
      setSaveStatus('exists')
      setTimeout(() => setSaveStatus(''), 2000)
    }
  }

  const handleJumpToSection = (sectionId) => {
    setActiveSection(sectionId)
    const targetEl = document.getElementById(sectionId)
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const formatCurrency = (amount, currency) => {
    if (amount === undefined || amount === null || Number.isNaN(Number(amount))) return ''
    const formatted = Number(amount).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    return currency === 'KES' ? `KES ${formatted}` : `$${formatted}`
  }

  const chartData = stockData
    ? {
        labels: stockData.dates,
        datasets: [
          {
            label: `${stockData.ticker} Close Price (${stockData.currency})`,
            data: stockData.close_prices,
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.10)',
            tension: 0.15,
            borderWidth: 2,
            spanGaps: true,
          },
          {
            label: 'ML Price Forecast (Next 30 Days)',
            data: stockData.predictions,
            borderColor: '#059669',
            borderDash: [5, 5],
            borderWidth: 2,
            tension: 0.15,
            pointRadius: 0,
            spanGaps: true,
          },
          {
            label: '100-Day MA',
            data: stockData.ma_100,
            borderColor: '#d97706',
            borderWidth: 1.5,
            tension: 0.15,
            pointRadius: 0,
            spanGaps: true,
          },
          {
            label: '200-Day MA',
            data: stockData.ma_200,
            borderColor: '#dc2626',
            borderWidth: 1.5,
            tension: 0.15,
            pointRadius: 0,
            spanGaps: true,
          },
        ],
      }
    : null

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { color: '#111827' } },
      title: {
        display: true,
        text: 'Historical Trend & Machine Learning Forecast',
        color: '#111827',
        font: { size: 16 },
      },
    },
    scales: {
      x: {
        ticks: { color: '#6b7280', maxTicksLimit: 12 },
        grid: { color: 'rgba(15, 23, 42, 0.06)' },
      },
      y: {
        ticks: { color: '#6b7280' },
        grid: { color: 'rgba(15, 23, 42, 0.06)' },
      },
    },
  }

  const upsideValue = Number(stockData?.upside_downside ?? 0)
  const consensusText = stockData?.consensus || 'Hold'

  return (
    <div className="bg-light text-dark min-vh-100 py-5">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <span className="text-uppercase small fw-bold text-success">
              Investor Workspace
            </span>
            <h2 className="fw-bold text-dark m-0">Stock Prediction Dashboard</h2>
          </div>
          <span className="badge bg-white text-dark border px-3 py-2 shadow-sm">
            NSE Kenya, Global Stocks &amp; Kenyan MMFs
          </span>
        </div>

        {/* Quick-Jump Section Navigation */}
        <div
          className="d-flex flex-nowrap overflow-auto gap-2 pb-2 mb-4"
          role="navigation"
          aria-label="Dashboard sections"
        >
          {SECTION_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm flex-shrink-0 fw-semibold rounded-pill px-3 ${
                activeSection === item.id
                  ? 'btn-success text-white'
                  : 'btn-white bg-white text-dark border shadow-sm'
              }`}
              onClick={() => handleJumpToSection(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Live FX Rate & Converter Bar */}
        <FxTickerBar />

        {/* User Watchlist Strip */}
        <Watchlist
          onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)}
          activeTicker={stockData?.ticker}
          refreshTrigger={watchlistRefresh}
        />

        {/* Search Form */}
        <div className="card bg-white border-0 shadow-sm rounded-4 p-4 mb-4">
          <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
            <div className="col-auto">
              <label htmlFor="tickerInput" className="col-form-label fw-semibold text-dark">
                Enter Ticker Symbol:
              </label>
            </div>
            <div className="col-auto">
              <input
                id="tickerInput"
                type="text"
                className="form-control bg-light text-dark border fw-semibold"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                placeholder="e.g. SCOM.NR, EQTY.NR, AAPL"
                required
              />
            </div>
            <div className="col-auto">
              <button
                type="submit"
                className="btn btn-success fw-semibold px-4"
                disabled={loading || cooldownSeconds > 0}
              >
                {loading
                  ? 'Analyzing...'
                  : cooldownSeconds > 0
                  ? `Wait ${cooldownSeconds}s`
                  : 'Fetch & Predict'}
              </button>
            </div>
            <div className="col-auto">
              <button
                type="button"
                className={`btn fw-semibold ${
                  saveStatus === 'saved'
                    ? 'btn-success text-white'
                    : saveStatus === 'exists'
                    ? 'btn-secondary text-white'
                    : 'btn-outline-dark bg-white'
                }`}
                onClick={saveCurrentToWatchlist}
                disabled={!stockData || saveStatus === 'saving'}
              >
                {saveStatus === 'saving'
                  ? 'Saving...'
                  : saveStatus === 'saved'
                  ? '✓ Saved!'
                  : saveStatus === 'exists'
                  ? 'Already Saved'
                  : '⭐ Save to Watchlist'}
              </button>
            </div>
          </form>
          {rateLimitNotice && cooldownSeconds > 0 && (
            <div className="alert alert-warning mt-3 mb-0 py-2 d-flex justify-content-between align-items-center">
              <span>{rateLimitNotice}</span>
              <span className="badge bg-dark text-white ms-2">{cooldownSeconds}s</span>
            </div>
          )}
          {error && <div className="alert alert-danger mt-3 mb-0 py-2">{error}</div>}
        </div>

        {/* Summary Metric Cards */}
        {stockData && (
          <div className="row mb-4">
            <div className="col-md-3 mb-3">
              <div className="card bg-white border-0 text-dark p-3 shadow-sm rounded-4 h-100">
                <h6 className="text-secondary text-uppercase small fw-semibold">Current Price</h6>
                <h3 className="fw-bold text-primary mb-0">
                  {formatCurrency(stockData.current_price, stockData.currency)}
                </h3>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card bg-white border-0 text-dark p-3 shadow-sm rounded-4 h-100">
                <h6 className="text-secondary text-uppercase small fw-semibold">30D Price Target</h6>
                <h3 className="fw-bold text-info mb-0">
                  {formatCurrency(stockData.price_target_30d, stockData.currency)}
                </h3>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card bg-white border-0 text-dark p-3 shadow-sm rounded-4 h-100">
                <h6 className="text-secondary text-uppercase small fw-semibold">Expected Upside</h6>
                <h3
                  className={`fw-bold mb-0 ${
                    upsideValue >= 0 ? 'text-success' : 'text-danger'
                  }`}
                >
                  {upsideValue >= 0 ? '+' : ''}
                  {upsideValue}%
                </h3>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card bg-white border-0 text-dark p-3 shadow-sm rounded-4 h-100">
                <h6 className="text-secondary text-uppercase small fw-semibold">Consensus Signal</h6>
                <h3
                  className={`fw-bold mb-0 ${
                    consensusText.includes('Buy')
                      ? 'text-success'
                      : consensusText.includes('Sell')
                      ? 'text-danger'
                      : 'text-warning'
                  }`}
                >
                  {consensusText}
                </h3>
              </div>
            </div>
          </div>
        )}

        {/* Chart Display Section */}
        {stockData && (
          <div id="section-chart" className="card bg-white border-0 p-4 shadow-sm rounded-4 mb-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="text-dark fw-bold m-0">{stockData.ticker} Analysis &amp; Forecast</h4>
              <span className="badge bg-success-subtle text-success px-3 py-2">
                ML Model Active
              </span>
            </div>
            <div className="bg-light rounded-3 p-3 border" style={{ height: '450px' }}>
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>
        )}

        {/* Core-Satellite Portfolio Allocator */}
        <div id="section-allocator">
          <PortfolioAllocator stockData={stockData} />
        </div>

        {/* NSE Net Trade & Dividend Break-Even Calculator */}
        <div id="section-breakeven">
          <TradeBreakEvenCalculator stockData={stockData} />
        </div>

        {/* MMF vs. Equity 30-Day Opportunity-Cost Comparator */}
        <div id="section-comparator">
          <MmfEquityComparator stockData={stockData} />
        </div>

        {/* Persistent Portfolio & Holdings Tracker */}
        <div id="section-holdings">
          <HoldingsTracker
            stockData={stockData}
            onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)}
          />
        </div>

        {/* Kenyan Dividend & Book-Closure Calendar */}
        <div id="section-dividends">
          <DividendCalendar
            onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)}
          />
        </div>

        {/* Global vs Local Gauge & Screener Table */}
        <div id="section-screener">
          <StockScreener
            onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)}
            onWatchlistUpdated={() => setWatchlistRefresh((prev) => prev + 1)}
          />
        </div>

        {/* All Kenyan Money Market Funds (KES & USD) */}
        <div id="section-mmfs">
          <KenyanMMFs onWatchlistUpdated={() => setWatchlistRefresh((prev) => prev + 1)} />
        </div>
      </div>
    </div>
  )
}

export default Dashboard