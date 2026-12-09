import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ia-writer-quattro/latin-400.css'
import '@fontsource/ia-writer-quattro/latin-400-italic.css'
import '@fontsource/ia-writer-quattro/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline-Nutzung: Service Worker nur im Produktions-Build (im Dev-Server stört er das Neuladen)
// und nicht in eingebetteten Rahmen (dort meist verboten)
const eingebettet = (() => {
  try {
    return window.top !== window.self
  } catch {
    return true
  }
})()
if (import.meta.env.PROD && !eingebettet && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* ohne Offline-Modus weiter */
    })
  })
}
