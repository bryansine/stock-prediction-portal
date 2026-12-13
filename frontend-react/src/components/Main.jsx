import { useState, useContext } from 'react'
import { Link } from 'react-router-dom'
import { AuthContext } from '../AuthProvider'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const TICKER_STRIP = [
  { symbol: 'SCOM.NR', label: 'Safaricom', value: 'KES 33.70', change: '+2.12%', positive: true },
  { symbol: 'KCB.NR', label: 'KCB Group', value: 'KES 41.25', change: '+3.40%', positive: true },
  { symbol: 'EABL.NR', label: 'EABL', value: 'KES 198.00', change: '+1.54%', positive: true },
  { symbol: 'ETICA MMF', label: 'KES Money Market', value: '11.45% p.a.', change: 'Net 9.73%', positive: true },
  { symbol: 'AAPL', label: 'Apple Inc.', value: '$242.80', change: '+1.85%', positive: true },
  { symbol: 'NSE-20', label: 'Benchmark Index', value: '2,048.60', change: '-0.42%', positive: false },
]

// Double once per half so the loop stays seamless even on wide desktop monitors
const HALF_TRACK = [...TICKER_STRIP, ...TICKER_STRIP]
const FULL_MARQUEE_ITEMS = [...HALF_TRACK, ...HALF_TRACK]

const PREVIEW_TICKERS = [
  {
    symbol: 'SCOM.NR',
    name: 'Safaricom PLC',
    market: 'NSE Kenya • KES',
    price: 'KES 33.70',
    target30d: 'KES 35.40',
    upside: '+5.04%',
    signal: 'Buy',
    dividendNote: '5.1% yield (5% WHT)',
    lineColor: '#059669',
    fillColor: 'rgba(16, 185, 129, 0.14)',
    labels: ['Now', '+5d', '+10d', '+15d', '+20d', '+25d', '+30d'],
    series: [33.7, 34.0, 34.25, 34.6, 34.85, 35.15, 35.4],
  },
  {
    symbol: 'KCB.NR',
    name: 'KCB Group PLC',
    market: 'NSE Kenya • KES',
    price: 'KES 41.25',
    target30d: 'KES 43.90',
    upside: '+6.42%',
    signal: 'Strong Buy',
    dividendNote: '6.9% yield (5% WHT)',
    lineColor: '#2563eb',
    fillColor: 'rgba(37, 99, 235, 0.14)',
    labels: ['Now', '+5d', '+10d', '+15d', '+20d', '+25d', '+30d'],
    series: [41.25, 41.7, 42.1, 42.6, 43.0, 43.5, 43.9],
  },
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    market: 'NASDAQ • USD',
    price: '$242.80',
    target30d: '$251.10',
    upside: '+3.42%',
    signal: 'Buy',
    dividendNote: '0.45% yield',
    lineColor: '#7c3aed',
    fillColor: 'rgba(124, 58, 237, 0.14)',
    labels: ['Now', '+5d', '+10d', '+15d', '+20d', '+25d', '+30d'],
    series: [242.8, 244.1, 245.5, 247.0, 248.4, 249.8, 251.1],
  },
]

const CORE_PILLARS = [
  {
    tag: 'ML Forecast',
    title: '30-Day Price & MA Engine',
    description:
      'Tracks historical close prices, 100-day & 200-day moving averages, and 30-day projections across NSE blue chips and US stocks.',
    badgeClass: 'bg-success-subtle text-success border border-success-subtle',
  },
  {
    tag: 'NSE Fee Math',
    title: 'Brokerage & Break-Even Tool',
    description:
      'Models 1.76% (< KES 100k) and 1.50% (≥ KES 100k) tiered brokerage plus 0.34% CMA/NSE/CDSC levies and CGT exemption.',
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
  },
  {
    tag: 'MMF Benchmark',
    title: '30-Day Opportunity Comparator',
    description:
      'Compares forecasted stock gains against CMA-licensed Kenyan Money Market Funds (Etica, Faulu, Lofty-Corban, GenAfrica) after 15% WHT.',
    badgeClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  },
  {
    tag: 'Portfolio & Dividends',
    title: 'Holdings & Book-Closure Calendar',
    description:
      'Saves KES and USD positions per user, tracks live unrealized P&L, and flags NSE book-closure dates net of 5% resident WHT.',
    badgeClass: 'bg-info-subtle text-info-emphasis border border-info-subtle',
  },
]

const Main = () => {
  const { isLoggedIn } = useContext(AuthContext)
  const [selectedPreview, setSelectedPreview] = useState(PREVIEW_TICKERS[0])
  const [quickCapital, setQuickCapital] = useState(50000)

  const capital = Math.max(Number(quickCapital) || 0, 0)
  const brokerageRate = capital >= 100000 ? 0.015 : 0.0176
  const oneWayFeeRate = brokerageRate + 0.0034
  const roundTripCost = capital * oneWayFeeRate * 2
  const breakEvenGainPct = oneWayFeeRate * 2 * 100
  const mmfNet30d = capital * (0.108 * 0.85) * (30 / 365)

  const miniChartData = {
    labels: selectedPreview.labels,
    datasets: [
      {
        label: `${selectedPreview.symbol} 30D Trajectory`,
        data: selectedPreview.series,
        borderColor: selectedPreview.lineColor,
        backgroundColor: selectedPreview.fillColor,
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2.5,
        pointBackgroundColor: selectedPreview.lineColor,
      },
    ],
  }

  const miniChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#111827',
        titleColor: '#f9fafb',
        bodyColor: '#f9fafb',
        padding: 8,
        displayColors: false,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#6b7280', font: { size: 10 } },
      },
      y: {
        grid: { color: 'rgba(15, 23, 42, 0.06)' },
        ticks: { color: '#6b7280', font: { size: 10 }, maxTicksLimit: 4 },
      },
    },
  }

  return (
    <div className="bg-light text-dark min-vh-100 pb-5">
      {/* Self-contained ticker animation styles */}
      <style>{`
        .spp-ticker-bar {
          width: 100%;
          overflow: hidden;
          position: relative;
        }
        .spp-ticker-track {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          width: max-content;
          animation: sppMarqueeSlide 28s linear infinite;
          will-change: transform;
        }
        .spp-ticker-bar:hover .spp-ticker-track {
          animation-play-state: paused;
        }
        .spp-ticker-item {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          margin-right: 2.5rem;
          white-space: nowrap;
          flex-shrink: 0;
        }
        @keyframes sppMarqueeSlide {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
      `}</style>

      {/* Moving Horizontal Market & MMF Ticker Ribbon (Delete this block if you want it removed) */}
      <div className="bg-white border-bottom py-2 spp-ticker-bar">
        <div className="spp-ticker-track py-1">
          {FULL_MARQUEE_ITEMS.map((item, idx) => (
            <div key={`${item.symbol}-${idx}`} className="spp-ticker-item">
              <span className="fw-bold small text-dark">{item.symbol}</span>
              <span className="small text-secondary">{item.value}</span>
              <span
                className={`badge rounded-pill ${
                  item.positive
                    ? 'bg-success-subtle text-success'
                    : 'bg-danger-subtle text-danger'
                }`}
              >
                {item.change}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="container pt-5">
        {/* Hero Section */}
        <div className="row align-items-center g-5 mb-5">
          <div className="col-lg-7">
            <div className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill bg-success-subtle text-success fw-semibold small mb-3">
              <span>●</span>
              <span>NSE Kenya • Global Equities • CMA Money Market Funds</span>
            </div>

            <h1 className="display-5 fw-bold text-dark lh-sm mb-3">
              Smarter Market Forecasts &amp;{' '}
              <span className="text-success">Net-of-Fee Clarity</span> for Kenyan Investors
            </h1>

            <p className="lead text-secondary mb-4">
              Combine 30-day ML price projections with real NSE brokerage and CDSC levies,
              compare returns against Kenyan Money Market Funds, and track your KES &amp; USD
              holdings in one clean workspace.
            </p>

            <div className="d-flex flex-wrap gap-3 mb-4">
              <Link to="/dashboard" className="btn btn-success btn-lg fw-semibold px-4 shadow-sm">
                {isLoggedIn ? 'Open Dashboard' : 'Explore Live Dashboard'}
              </Link>
              {!isLoggedIn && (
                <Link
                  to="/register"
                  className="btn btn-outline-dark btn-lg fw-semibold px-4 bg-white"
                >
                  Create Free Account
                </Link>
              )}
            </div>

            {/* Key Local Rules Row */}
            <div className="row g-3 pt-3 border-top">
              <div className="col-4">
                <div className="fw-bold text-dark fs-5">0.34%</div>
                <small className="text-secondary">CMA / NSE / CDSC Levies</small>
              </div>
              <div className="col-4">
                <div className="fw-bold text-success fs-5">5% WHT</div>
                <small className="text-secondary">Resident Dividend Tax</small>
              </div>
              <div className="col-4">
                <div className="fw-bold text-primary fs-5">KES &amp; USD</div>
                <small className="text-secondary">Dual-Currency Portfolio</small>
              </div>
            </div>
          </div>

          {/* Right Card with Mini Forecast Graph */}
          <div className="col-lg-5">
            <div className="card bg-white border-0 shadow-sm rounded-4 p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <span className="text-uppercase small fw-bold text-success">
                    30D Forecast Preview
                  </span>
                  <h5 className="fw-bold text-dark mb-0">{selectedPreview.name}</h5>
                  <small className="text-secondary">{selectedPreview.market}</small>
                </div>
                <span className="badge bg-success-subtle text-success fs-6 px-3 py-2">
                  {selectedPreview.signal}
                </span>
              </div>

              {/* Switcher Pills */}
              <div className="d-flex gap-2 mb-3">
                {PREVIEW_TICKERS.map((item) => {
                  const active = selectedPreview.symbol === item.symbol
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      className={`btn btn-sm flex-fill fw-semibold ${
                        active ? 'btn-dark text-white' : 'btn-light border text-dark'
                      }`}
                      onClick={() => setSelectedPreview(item)}
                    >
                      {item.symbol}
                    </button>
                  )
                })}
              </div>

              {/* Mini Chart.js Trajectory */}
              <div className="bg-light rounded-3 p-3 border mb-3" style={{ height: '165px' }}>
                <Line data={miniChartData} options={miniChartOptions} />
              </div>

              {/* Price & Upside Summary */}
              <div className="row g-2 text-center bg-light rounded-3 p-2 border mb-3">
                <div className="col-4">
                  <small className="text-secondary d-block">Spot</small>
                  <span className="fw-bold text-dark small">{selectedPreview.price}</span>
                </div>
                <div className="col-4 border-start border-end">
                  <small className="text-secondary d-block">30D Target</small>
                  <span className="fw-bold text-primary small">{selectedPreview.target30d}</span>
                </div>
                <div className="col-4">
                  <small className="text-secondary d-block">Upside</small>
                  <span className="fw-bold text-success small">{selectedPreview.upside}</span>
                </div>
              </div>

              <div className="d-flex justify-content-between align-items-center">
                <small className="text-secondary">{selectedPreview.dividendNote}</small>
                <Link to="/dashboard" className="btn btn-sm btn-success fw-semibold px-3">
                  Full Analysis →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Core Features Grid */}
        <div className="mb-5">
          <div className="mb-4">
            <span className="text-uppercase small fw-bold text-success">Platform Capabilities</span>
            <h2 className="fw-bold text-dark mt-1">Built for Real Execution on the NSE &amp; Beyond</h2>
          </div>

          <div className="row g-4">
            {CORE_PILLARS.map((pillar) => (
              <div key={pillar.title} className="col-md-6 col-lg-3">
                <div className="card bg-white border-0 shadow-sm rounded-4 h-100 p-4">
                  <span className={`badge align-self-start mb-3 px-2 py-1 ${pillar.badgeClass}`}>
                    {pillar.tag}
                  </span>
                  <h5 className="fw-bold text-dark mb-2">{pillar.title}</h5>
                  <p className="text-secondary small mb-0">{pillar.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Break-Even vs MMF Quick Calculator */}
        <div className="card bg-white border-0 shadow-sm rounded-4 p-4 p-md-5 mb-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-5">
              <span className="badge bg-primary-subtle text-primary mb-2">Interactive Check</span>
              <h3 className="fw-bold text-dark">NSE Trade Fees vs. 30-Day MMF</h3>
              <p className="text-secondary small mb-3">
                Test an investment amount in KES to check round-trip trading costs alongside a
                10.8% gross Money Market Fund benchmark (net of 15% WHT).
              </p>
              <label className="form-label small fw-semibold text-dark">
                Investment Amount (KES)
              </label>
              <input
                type="number"
                min="1000"
                step="5000"
                className="form-control form-control-lg bg-light border fw-bold text-dark"
                value={quickCapital}
                onChange={(e) => setQuickCapital(e.target.value)}
              />
            </div>

            <div className="col-lg-7">
              <div className="row g-3">
                <div className="col-sm-4">
                  <div className="bg-light border rounded-3 p-3 h-100">
                    <small className="text-secondary d-block mb-1">Round-Trip Fees</small>
                    <div className="fw-bold text-danger fs-5">
                      KES {roundTripCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </div>
                    <small className="text-secondary">
                      {(brokerageRate * 100).toFixed(2)}% + 0.34%
                    </small>
                  </div>
                </div>

                <div className="col-sm-4">
                  <div className="bg-light border rounded-3 p-3 h-100">
                    <small className="text-secondary d-block mb-1">Break-Even Move</small>
                    <div className="fw-bold text-primary fs-5">
                      +{breakEvenGainPct.toFixed(2)}%
                    </div>
                    <small className="text-secondary">Required to cover fees</small>
                  </div>
                </div>

                <div className="col-sm-4">
                  <div className="bg-light border rounded-3 p-3 h-100">
                    <small className="text-secondary d-block mb-1">30D Net MMF</small>
                    <div className="fw-bold text-success fs-5">
                      +KES {mmfNet30d.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </div>
                    <small className="text-secondary">After 15% WHT</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA Banner */}
        <div className="card bg-success text-white border-0 shadow-sm rounded-4 p-4 p-md-5 text-center">
          <h3 className="fw-bold mb-2">Start Tracking Your NSE &amp; Global Positions</h3>
          <p className="mb-4 opacity-90">
            Jump into the full dashboard for 30-day ML charts, persistent portfolio logging, and
            NSE dividend book-closure dates.
          </p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/dashboard" className="btn btn-light btn-lg fw-bold text-success px-4">
              Launch Dashboard
            </Link>
            {!isLoggedIn && (
              <Link to="/login" className="btn btn-outline-light btn-lg fw-semibold px-4">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Main