/* eslint-disable */

import { useContext, useState } from 'react'
import axios from 'axios'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthProvider';

const Login = () => {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const navigate = useNavigate()
    const {isLoggedIn, setIsLoggedIn} = useContext(AuthContext)

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');

        const userData = { username, password };
        console.log('userData==>', userData);

        try {
            const response = await axios.post('http://127.0.0.1:8000/api/v1/token/', userData);
            // Save tokens to localStorage for future authenticated requests
            localStorage.setItem('accessToken', response.data.access);
            localStorage.setItem('refreshToken', response.data.refresh);
            console.log('Login successful:', response.data);
            setIsLoggedIn(true)
            navigate('/dashboard')
            
            // TODO: Redirect user to dashboard/home page here
        } catch (error) {
            console.error('Login error:', error.response?.data || error.message);
            setErrorMsg('Invalid username or password. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-md-6 bg-light-dark p-5 rounded">
                        <h3 className="text-light text-center mb-4">Login in to our Portal</h3>
                        <form onSubmit={handleLogin}>
                            <div className="mb-3">
                                <input 
                                    type="text" 
                                    className="form-control"  
                                    placeholder="Enter Username" 
                                    value={username}   
                                    onChange={(e) => setUsername(e.target.value)} 
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <input 
                                    type="password" 
                                    className="form-control" 
                                    placeholder="Enter password" 
                                    value={password} 
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>

                            {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

                            {loading ? (
                                <button type="submit" className="btn btn-info d-block mx-auto disabled" disabled={loading}> 
                                    <FontAwesomeIcon icon={faSpinner} spin /> Logging in...
                                </button>
                            ) : (
                                <button type="submit" className="btn btn-info d-block mx-auto">Login</button>
                            )}
                        </form>
                    </div>
                </div>
            </div>    
        </>
    )
}

export default Login