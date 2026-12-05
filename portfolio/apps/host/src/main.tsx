import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './labs.css'
import './journey.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
