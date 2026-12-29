import { Routes, Route } from 'react-router-dom'
import './App.css'
import Social from './social'
import Home from './home'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/social" element={<Social />} />
    </Routes>
  )
}


export default App
