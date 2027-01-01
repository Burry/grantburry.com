import './styles/index.css'
import { mount } from './islands'

const stop = mount()

if (import.meta.hot) {
  import.meta.hot.accept()
  import.meta.hot.dispose(stop)
}

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js').catch(() => {
    // The site only needs it offline.
  })
