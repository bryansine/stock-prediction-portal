// import React from 'react'
import { Link } from "react-router-dom"
import Button from "./Button"

const Header = () => {
  return (
    <>
    <nav className="navbar container pt-3 pb-3 align-items-start">
        <Link className="navbar-brand text-light" to="/">Stock prediction portal</Link>   
        <div>
            <Button text='Login' class='btn-outline-info ' url= "/login" />
                &nbsp;
            <Button  text='Register' class="btn-info" url = "/register" />
        </div>
    </nav>           

    </>

)
}
<h1> </h1>
export default Header