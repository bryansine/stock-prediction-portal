import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AuthContext } from '../AuthProvider'
import { useContext } from 'react'

const Header = () => {
  const { isLoggedIn, setIsLoggedIn } = useContext(AuthContext)
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setIsLoggedIn(false)
    navigate('/login')
  }

  return (
    <header className="bg-white border-bottom shadow-sm sticky-top">
      <nav className="navbar navbar-expand-md container py-3">
        {/* Brand Identity */}
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-dark m-0" to="/">
          <span className="badge bg-success text-white px-2 py-1">SPP</span>
          <span>Stock Prediction Portal</span>
        </Link>

        {/* Navigation Links & Auth Actions */}
        <div className="d-flex align-items-center gap-2 gap-md-3 ms-auto">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link small fw-semibold px-2 ${isActive ? 'text-success' : 'text-secondary'}`
            }
          >
            Home
          </NavLink>

          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `nav-link small fw-semibold px-2 ${isActive ? 'text-success' : 'text-secondary'}`
            }
          >
            Analytics Dashboard
          </NavLink>

          {isLoggedIn ? (
            <div className="d-flex align-items-center gap-2 ms-2">
              <Link to="/dashboard" className="btn btn-sm btn-success fw-semibold px-3">
                Dashboard
              </Link>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger fw-semibold px-3"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="d-flex align-items-center gap-2 ms-2">
              <Link to="/login" className="btn btn-sm btn-outline-dark fw-semibold px-3">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-sm btn-success fw-semibold px-3">
                Get Started
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Header