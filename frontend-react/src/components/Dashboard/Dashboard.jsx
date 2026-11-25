import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'
import StockScreener from './StockScreener' // NEW import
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
  const [ticker, setTicker] = useState('AAPL')
  const [stockData, setStockData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchStockData = async (targetTicker) => {
    const symbolToFetch = targetTicker || ticker
    setLoading(true)
    setError('')

    try {
      const response = await axiosInstance.post('/predict/', {
        ticker: symbolToFetch.trim().toUpperCase()
      })
      setStockData(response.data)
      setTicker(symbolToFetch.toUpperCase())
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.error || 'Failed to fetch stock data. Please check the ticker symbol.')
    } finally {
      setLoading(false)
    }
  }

  // Fetch default stock on initial load
  useEffect(() => {
    fetchStockData('AAPL')
  }, [])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchStockData(ticker)
  }

  const chartData = stockData ? {
    labels: stockData.dates,
    datasets: [
      {
        label: `${stockData.ticker} Close Price`,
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
  } : null

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#ffffff' }
      },
      title: {
        display: true,
        text: `Historical Trend & Machine Learning Forecast`,
        color: '#ffffff',
        font: { size: 16 }
      },
    },
    scales: {
      x: {
        ticks: { color: '#adb5bd', maxTicksLimit: 12 },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      },
      y: {
        ticks: { color: '#adb5bd' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      }
    }
  }

  return (
    <div className="container py-5 text-light">
      <h2 className="mb-4 fw-bold">Stock Prediction Dashboard</h2>
      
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
              placeholder="e.g. TSLA, GOOGL"
              required
            />
          </div>
          <div className="col-auto">
            <button type="submit" className="btn btn-primary px-4" disabled={loading}>
              {loading ? 'Analyzing...' : 'Fetch & Predict'}
            </button>
          </div>
        </form>
        {error && <div className="alert alert-danger mt-3 mb-0 py-2">{error}</div>}
      </div>

      {/* Summary Metrics Cards */}
      {stockData && (
        <div className="row mb-4">
          <div className="col-md-4 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm">
              <h6 className="text-muted text-uppercase small">Current Price</h6>
              <h3 className="fw-bold text-primary">${stockData.current_price}</h3>
            </div>
          </div>
          <div className="col-md-4 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm">
              <h6 className="text-muted text-uppercase small">1-Year High</h6>
              <h3 className="fw-bold text-success">${stockData.max_price}</h3>
            </div>
          </div>
          <div className="col-md-4 mb-3">
            <div className="card bg-dark border-secondary text-light p-3 shadow-sm">
              <h6 className="text-muted text-uppercase small">1-Year Low</h6>
              <h3 className="fw-bold text-danger">${stockData.min_price}</h3>
            </div>
          </div>
        </div>
      )}

      {/* Chart Display Section */}
      {stockData && (
        <div className="card bg-dark border-secondary p-4 shadow mb-5">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="text-primary m-0">{stockData.ticker} Analysis & Forecast</h4>
            <span className="badge bg-success">ML Model Active</span>
          </div>
          <div style={{ height: '450px' }}>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* NEW: WallStreetZen-inspired Stock Screener Table */}
      <StockScreener onSelectTicker={(selectedTicker) => fetchStockData(selectedTicker)} />
    </div>
  )
}

export default Dashboard