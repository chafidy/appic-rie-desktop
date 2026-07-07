import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useToast } from './hooks/useToast'
import { getErrorMessage } from './lib/errors'
import './styles/globals.css'

window.addEventListener('unhandledrejection', (event) => {
  console.error('Promesse rejetée non gérée:', event.reason)
  useToast.getState().error(event.reason)
})

window.addEventListener('error', (event) => {
  console.error('Erreur globale non gérée:', event.error)
  useToast.getState().push('error', getErrorMessage(event.error ?? event.message))
})

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
