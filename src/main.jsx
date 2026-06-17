import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AulaProvider } from "./context/AulaContext"

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AulaProvider>
      <App />
    </AulaProvider>
  </StrictMode>,
)
