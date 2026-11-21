import React, { Children } from 'react'
import { useContext } from 'react'
import { AuthContext } from '../AuthProvider'
import { Navigate } from 'react-router-dom'

const privateRoute = (children) => {
    const {isLoggedIn} = useContext(AuthContext)
    return isLoggedIn ? (
        Children
    ) : (
        < Navigate to= '/login' />
    )

}

export default privateRoute