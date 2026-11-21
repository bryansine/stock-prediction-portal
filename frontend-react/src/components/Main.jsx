// import React from 'react'

import Button from "./Button"

const Main = () => {
  return (

    <>
        <div className="container">
            <div className="p-5 text-center bg-light-dark rounded ">
                <h1 className="text-light">Stock prediction portal</h1>
                <p className="text-light lead">This is a stock prediction portal where you can predict the stock prices of various companies </p>
                {/* <a className="btn btn-info" href="" >Login</a> */}
                <Button  text="Explore Now" class ="btn-outline-info" url="/dashboard" />
            </div>
        </div>
    </>
  )
}

export default Main