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

const Dashboard = () => {
  const [ticker, setTicker] = useState('SCOM.NR')
  const [stockData, setStockData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [watchlistRefresh, setWatchlistRefresh] = useState(0)
  const [saveStatus, setSaveStatus] = useState('')

  const fetchStockData = async (targetTicker, shouldScroll = false) => {
    const symbolToFetch = (targetTicker || ticker).trim().toUpperCase()
    if (!symbolToFetch) return

    setTicker(symbolToFetch)
    setLoading(true)
    setError('')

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
      setError(
        err.response?.data?.error || 'Failed to fetch stock data. Check that Django is running.'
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
          setError(
            err.response?.data?.error || 'Failed to fetch stock data. Check that Django is running.'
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
            borderColor: 'rgb(13, 110, 253)',
            backgroundColor: 'rgba(13, 110, 253, 0.1)',
            tension: 0.1,
            borderWidth: 2,
            spanGaps: true,
          },
          {
            label: 'ML Price Forecast (Next 30 Days)',
            data: stockData.predictions,
            borderColor: 'rgb(40, 167, 69)',
            borderDash: [5, 5],
            borderWidth: 2,
            tension: 0.1,
            pointRadius: 0,
            spanGaps: true,
          },
          {
            label: '100-Day MA',
            data: stockData.ma_100,
            borderColor: 'rgb(255, 193, 7)',
            borderWidth: 1.5,
            tension: 0.1,
            pointRadius: 0,
            spanGaps: true,
          },
          {
            label: '200-Day MA',
            data: stockData.ma_200,
            borderColor: 'rgb(220, 53, 69)',
            borderWidth: 1.5,
            tension: 0.1,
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
      legend: { position: 'top', labels: { color: '#ffffff' } },
      title: {
        display: true,
        text: 'Historical Trend & Machine Learning Forecast',
        color: '#ffffff',
        font: { size: 16 },
      },
    },
    scales: {
      x: {
        ticks: { color: '#adb5bd', maxTicksLimit: 12 },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
      },
      y: {
        ticks: { color: '#adb5bd' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
      },
    },
  }

  const upsideValue = Number(stockData?.upside_downside ?? 0)
  const consensusText = stockData?.consensus || 'Hold'

  return (
    <div className="container py-5 text-light">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <h2 className="fw-bold m-0">Stock Prediction Dashboard</h2>
        <span className="badge bg-secondary">NSE Kenya, Global Stocks &amp; Kenyan MMFs</span>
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
      <div className="card bg-dark border-secondary p-4 mb-4 shadow">
        <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
          <div className="col-auto">
            <label htmlFor="tickerInput" className="col-form-label fw-semibold text-light">
              Enter Ticker Symbol:
            </label>
          </div>
          <div className="col-auto">
            <input
              id="tickerInput"
              type="text"
              className="form-control bg-secondary text-light border-0"
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              placeholder="e.g. SCOM.NR, EQTY.NR, AAPL"
              required
            />
          </div>
          <div className="col-auto">
            <button type="submit" className="btn btn-primary px-4" disabled={loading}>
              {loading ? 'Analyzing...' : 'Fetch & Predict'}
            </button>
          </div>
          <div className="col-auto">
            <button
              type="button"
              className={`btn ${
                saveStatus === 'saved'
                  ? 'btn-success'
                  : saveStatus === 'exists'
                  ? 'btn-secondary'
                  : 'btn-outline-warning'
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
        {error && <div className="alert alert-danger mt-3 mb-0 py-2">{error}</div>}
      </div>

      {/* Summary Metric Cards */}
      {stockData && (
        <div className="row mb-4">
          <div className="col-md-3 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm h-100">
              <h6 className="text-muted text-uppercase small">Current Price</h6>
              <h3 className="fw-bold text-primary mb-0">
                {formatCurrency(stockData.current_price, stockData.currency)}
              </h3>
            </div>
          </div>
          <div className="col-md-3 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm h-100">
              <h6 className="text-muted text-uppercase small">30D Price Target</h6>
              <h3 className="fw-bold text-info mb-0">
                {formatCurrency(stockData.price_target_30d, stockData.currency)}
              </h3>
            </div>
          </div>
          <div className="col-md-3 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm h-100">
              <h6 className="text-muted text-uppercase small">Expected Upside</h6>
              <h3 className={`fw-bold mb-0 ${upsideValue >= 0 ? 'text-success' : 'text-danger'}`}>
                {upsideValue >= 0 ? '+' : ''}
                {upsideValue}%
              </h3>
            </div>
          </div>
          <div className="col-md-3 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm h-100">
              <h6 className="text-muted text-uppercase small">Consensus Signal</h6>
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
        <div className="card bg-dark border-secondary p-4 shadow mb-5">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="text-primary m-0">{stockData.ticker} Analysis &amp; Forecast</h4>
            <span className="badge bg-success">ML Model Active</span>
          </div>
          <div style={{ height: '450px' }}>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Core-Satellite Portfolio Allocator */}
      <PortfolioAllocator stockData={stockData} />

      {/* NSE Net Trade & Dividend Break-Even Calculator */}
      <TradeBreakEvenCalculator stockData={stockData} />

      {/* MMF vs. Equity 30-Day Opportunity-Cost Comparator */}
      <MmfEquityComparator stockData={stockData} />

      {/* Persistent Portfolio & Holdings Tracker */}
      <HoldingsTracker
        stockData={stockData}
        onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)}
      />

      {/* Kenyan Dividend & Book-Closure Calendar */}
      <DividendCalendar onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)} />

      {/* Global vs Local Gauge & Screener Table */}
      <StockScreener
        onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker, true)}
        onWatchlistUpdated={() => setWatchlistRefresh((prev) => prev + 1)}
      />

      {/* All Kenyan Money Market Funds (KES & USD) */}
      <KenyanMMFs onWatchlistUpdated={() => setWatchlistRefresh((prev) => prev + 1)} />
    </div>
  )
}

export default Dashboard