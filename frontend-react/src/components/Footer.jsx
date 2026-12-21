import { useContext } from 'react'
import { Link } from 'react-router-dom'
import { AuthContext } from '../AuthProvider'

const Footer = () => {
  const { isLoggedIn } = useContext(AuthContext)
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-white text-dark border-top pt-5 pb-4 mt-5">
      <div className="container">
        <div className="row g-4 pb-4">
          {/* Column 1: Brand Identity & Local Market Summary */}
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="fw-bold fs-4 tracking-tight text-dark">
                STOCK PREDICTION PORTAL
              </span>
            </div>
            <p className="text-secondary small mb-3">
              Retail market intelligence built around Kenyan and global equities—combining
              30-day trend projections, NSE brokerage &amp; CDSC fee math, Money Market Fund
              opportunity-cost checks, and persistent portfolio tracking.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                NSE Kenya
              </span>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1">
                Global Stocks
              </span>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1">
                CMA MMFs
              </span>
            </div>
          </div>

          {/* Column 2: Platform Tools */}
          <div className="col-6 col-md-4 col-lg-3">
            <h6 className="fw-bold text-secondary small mb-3">Analytics &amp; Tools</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
              <li>
                <Link to="/dashboard" className="text-decoration-none text-dark">
                  30D ML Stock Forecast
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-decoration-none text-dark">
                  NSE Break-Even Calculator
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-decoration-none text-dark">
                  MMF vs. Equity Comparator
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-decoration-none text-dark">
                  Persistent Holdings Tracker
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-decoration-none text-dark">
                  Kenyan Dividend Calendar
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Account & Access */}
          <div className="col-6 col-md-4 col-lg-2">
            <h6 className="fw-bold text-secondary small mb-3">Account</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
              <li>
                <Link to="/" className="text-decoration-none text-dark">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-decoration-none text-dark">
                  Dashboard
                </Link>
              </li>
              {!isLoggedIn && (
                <>
                  <li>
                    <Link to="/login" className="text-decoration-none text-dark">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="text-decoration-none text-dark">
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Column 4: Kenya Fee & Tax Reference */}
          <div className="col-md-4 col-lg-3">
            <h6 className="fw-bold text-secondary small mb-3">Kenya Fee &amp; Tax Rules</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 small text-secondary mb-0">
              <li>
                <strong className="text-dark">NSE Brokerage:</strong> 1.76% (&lt;KES 100k) / 1.50%
                (&ge;KES 100k)
              </li>
              <li>
                <strong className="text-dark">Statutory Levies:</strong> 0.34% (CMA/NSE/CDSC)
              </li>
              <li>
                <strong className="text-dark">NSE Dividends:</strong> 5% resident WHT; CGT exempt
                on listed shares
              </li>
              <li>
                <strong className="text-dark">MMF Interest:</strong> 15% withholding tax
              </li>
            </ul>
          </div>
        </div>

        <hr className="border-secondary-subtle my-3" />

        {/* Bottom Copyright & Disclaimer Strip */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 small text-secondary mb-2">
          <span className="fw-medium text-dark">
            &copy; {currentYear} Stock Prediction Portal. All rights reserved.
          </span>
          <span>0.34% Levies &bull; 5% Resident Dividend WHT &bull; 15% MMF WHT</span>
        </div>

        <p className="text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
          Disclaimer: Price forecasts, fee calculations, and yield comparisons are for educational
          and informational purposes only and do not constitute licensed financial or investment
          advice. Always verify live market data, CDSC book-closure notices, and CMA-regulated fund
          details before investing.
        </p>
      </div>
    </footer>
  )
}

export default Footer