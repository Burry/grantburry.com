import './app.css'
import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'

import { App, type Page } from './app'

const root = document.getElementById('root')
if (root) {
  hydrateRoot(
    root,
    <StrictMode>
      <App page={root.dataset.page as Page} />
    </StrictMode>
  )
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js')
}
