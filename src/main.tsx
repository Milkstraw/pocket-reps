import '@fontsource/archivo/latin-500.css'
import '@fontsource/archivo/latin-700.css'
import '@fontsource/archivo/latin-900.css'
import './styles/app.css'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { boot } from './db/store'
import { applyTheme } from './theme'

applyTheme()

boot()
  .catch((e) => console.error('boot failed', e))
  .finally(() => createRoot(document.getElementById('root')!).render(<App />))
