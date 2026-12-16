import { useState, useEffect } from 'react'
import axiosInstance from '../../axiosInstance'

const Watchlist = ({ onSelectTicker, activeTicker, refreshTrigger }) => {
  const [watchlist, setWatchlist] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchWatchlist = () => {
    axiosInstance
      .get('/watchlist/')
      .then((res) => {
        setWatchlist(res.data || [])
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load watchlist:', err)
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchWatchlist()
  }, [refreshTrigger])

  const removeFromWatchlist = async (e, symbol) => {
    e.stopPropagation()
    try {
      await axiosInstance.delete(`/watchlist/${encodeURIComponent(symbol)}/`)
      setWatchlist((prev) => prev.filter((item) => item.symbol !== symbol))
    } catch (err) {
      console.error('Failed to remove from watchlist:', err)
    }
  }

  const handleCardClick = (item) => {
    if (item.asset_type === 'STOCK') {
      onSelectTicker(item.symbol)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      const mmfSection = document.getElementById('kenyan-mmfs-section')
      if (mmfSection) {
        mmfSection.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <div className="card bg-white border-0 p-3 shadow-sm rounded-4 mb-4 text-dark">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-2 gap-2">
        <div className="d-flex align-items-center gap-2">
          <span className="fw-bold text-dark">⭐ Watchlist</span>
          <span
            className="badge rounded-pill bg-light text-secondary border"
            style={{ fontSize: '0.72rem' }}
          >
            {watchlist.length}
          </span>
        </div>
        <small className="text-secondary">
          Click a stock to load forecast or an MMF to jump to yields
        </small>
      </div>

      {loading ? (
        <div className="text-secondary small py-2">Loading saved tickers...</div>
      ) : watchlist.length === 0 ? (
        <div className="text-secondary small py-2 px-3 rounded-3 bg-light border">
          No saved assets yet. Search any ticker below or click <b>⭐</b> in the screener or MMF table to pin it here.
        </div>
      ) : (
        <div className="d-flex flex-wrap gap-2 pt-1">
          {watchlist.map((item) => {
            const isActive = activeTicker === item.symbol
            return (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                style={{
                  cursor: 'pointer',
                  minWidth: '190px',
                  transition: 'all 0.2s ease-in-out',
                }}
                className={`watchlist-card p-2 px-3 rounded-3 border d-flex justify-content-between align-items-start ${
                  isActive
                    ? 'bg-primary-subtle border-primary shadow-sm'
                    : 'bg-light border'
                }`}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#eff6ff'
                    e.currentTarget.style.borderColor = '#93c5fd'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#f8f9fa'
                    e.currentTarget.style.borderColor = '#dee2e6'
                  }
                }}
              >
                <div className="me-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-bold text-primary">{item.symbol}</span>
                    <span
                      className={`badge ${
                        item.asset_type === 'STOCK'
                          ? 'bg-success-subtle text-success border border-success-subtle'
                          : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'
                      }`}
                      style={{ fontSize: '0.62rem' }}
                    >
                      {item.asset_type}
                    </span>
                  </div>
                  <div
                    className="text-secondary small text-truncate"
                    style={{ maxWidth: '145px', fontSize: '0.78rem' }}
                    title={item.name}
                  >
                    {item.name}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-sm p-0 text-secondary border-0 remove-btn"
                  title="Remove from watchlist"
                  style={{ lineHeight: 1, fontSize: '1.1rem', transition: 'color 0.15s' }}
                  onClick={(e) => removeFromWatchlist(e, item.symbol)}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#dc3545')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#6c757d')}
                >
                  &times;
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Watchlist