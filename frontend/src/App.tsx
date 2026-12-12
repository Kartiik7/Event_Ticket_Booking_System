import { BrowserRouter, Route, Routes } from 'react-router-dom'

function PlaceholderPage() {
  return (
    <main>
      <h1>Event Ticket Booking</h1>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<PlaceholderPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
