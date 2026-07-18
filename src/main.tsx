import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { setupPWA } from './pwa'
import { setupBackHandler } from './back'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

setupPWA()
setupBackHandler()

// iOS Safari で :active（押下フィードバック）を発火させるためのおまじない
document.addEventListener('touchstart', () => {}, { passive: true })
