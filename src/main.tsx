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

// iOS Safari は :active の発火に touch リスナーの存在が必要（押下フィードバック規則の前提）。
document.addEventListener('touchstart', () => {}, { passive: true })
