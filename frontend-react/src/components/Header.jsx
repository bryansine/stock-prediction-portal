import { Link, useNavigate } from "react-router-dom"
import Button from "./Button"
import { AuthContext } from "../AuthProvider"
import { useContext } from "react"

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
        <>
            <nav className="navbar container pt-3 pb-3 align-items-start">
                <Link className="navbar-brand text-light" to="/">Stock Prediction Portal</Link>
                <div>
                    {isLoggedIn ? (
                        <>
                        <Button text='dashboard' class='btn-outline-info' url="/login" />
                        &nbsp;
                        <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
                        </>
                    ) : (
                        <>
                            <Button text='Login' class='btn-info' url="/dashboard" />
                            &nbsp;
                            <Button text='Register' class="btn-info" url="/register" />
                        </>
                    )}
                </div>
            </nav>
        </>
    )
}

export default Header