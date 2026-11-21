import React from 'react'
import { useEffect } from 'react'
import axios from 'axios'
import axiosInstance from '../../axiosInstance'

const Dashboard = () => {
    useEffect(()=>{
        const fetchProtectectedData = async() =>{
            try{
                const response = await axiosInstance.get('/protected-view/');
                console.log('Success: ', response.data)
            }
            catch(error){
                console.error('Error fetching data', error)
            }
        }
        fetchProtectectedData();
    },[])
  return (
    <div className='text-light container'>Dashboard</div>
  )
}

export default Dashboard