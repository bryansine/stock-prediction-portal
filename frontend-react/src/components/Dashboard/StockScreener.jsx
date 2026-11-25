import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const StockScreener = ({ onSelectTicker }) => {
  const [stocks, setStocks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchScreenerData = async () => {
      try {
        const response = await axiosInstance.get('/screener/')
        setStocks(response.data)
      } catch (err) {
        console.error(err)
        setError('Failed to load market screener data.')
      } finally {
        setLoading(false)
      }
    }

    fetchScreenerData()
  }, [])

  // Format Market Cap cleanly (e.g., $3.21T or $850.4B)
  const formatMarketCap = (marketCap) => {
    if (!marketCap) return 'N/A'
    if (marketCap >= 1e12) return `$${(marketCap / 1e12).toFixed(2)}T`
    if (marketCap >= 1e9) return `$${(marketCap / 1e9).toFixed(2)}B`
    if (marketCap >= 1e6) return `$${(marketCap / 1e6).toFixed(2)}M`
    return `$${marketCap.toLocaleString()}`
  }

  if (loading) {
    return <div className="text-muted text-center py-4">Loading Market Screener...</div>
  }

  if (error) {
    return <div className="alert alert-danger py-2">{error}</div>
  }

  return (
    <div className="card bg-dark border-secondary shadow p-4 mb-5">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="text-light m-0">Market Screener & Forecast Watchlist</h4>
        <span className="badge bg-primary">Live Data</span>
      </div>
      <div className="table-responsive">
        <table className="table table-dark table-hover align-middle mb-0">
          <thead>
            <tr className="text-muted small text-uppercase border-secondary">
              <th>Ticker</th>
              <th>Company</th>
              <th>Market Cap</th>
              <th>Price</th>
              <th>30D Price Target</th>
              <th>Upside / Downside</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((stock) => {
              const isPositive = stock.upside_downside >= 0
              return (
                <tr key={stock.ticker} style={{ cursor: 'pointer' }} onClick={() => onSelectTicker(stock.ticker)}>
                  <td className="fw-bold text-primary">{stock.ticker}</td>
                  <td className="text-light">{stock.company}</td>
                  <td className="text-secondary">{formatMarketCap(stock.market_cap)}</td>
                  <td className="text-light">${stock.price}</td>
                  <td className="text-info fw-semibold">${stock.price_target}</td>
                  <td>
                    <span className={`badge ${isPositive ? 'bg-success' : 'bg-danger'} bg-opacity-75 px-2 py-1`}>
                      {isPositive ? '+' : ''}{stock.upside_downside}%
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn btn-sm btn-outline-primary"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectTicker(stock.ticker)
                      }}
                    >
                      Analyze
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default StockScreener