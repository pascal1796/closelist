import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import PublicSite from './features/PublicSite'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PublicSite />
  </StrictMode>,
)
