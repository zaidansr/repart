import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './details.css'
import './native.css'
import './theme.css'
import './budget.css'
import { initNative } from './native'
import { PreferencesProvider } from './Preferences'
initNative()
createRoot(document.getElementById('root')!).render(
  <PreferencesProvider>
    <App />
  </PreferencesProvider>,
)
