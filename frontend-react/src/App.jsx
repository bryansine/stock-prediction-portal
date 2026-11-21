import './assets/CSS/style.css'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Main from './components/Main'
import Footer from './components/Footer'
import Register from './components/Register'
import Login from './components/Login'
import AuthProvider from './AuthProvider'
import Dashboard from './components/Dashboard/Dashboard'
import privateRoute from './components/privateRoute'



function App() {
  return (
    <>
    <AuthProvider>
      <BrowserRouter>
        <Header />
        <Routes>
          <Route path='/' element={<Main />} />
          <Route path='/register' element={<Register />} />
          <Route path='/login' element={< Login/>} />
          <Route path='/dashboard' element={<privateRoute><Dashboard/></privateRoute>} />
        </Routes>
        <Footer />
      </BrowserRouter>
      </AuthProvider>
    </>
  )
}

export default App