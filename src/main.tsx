import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './details.css'
import './native.css'
import { initNative } from './native'
initNative()
createRoot(document.getElementById('root')!).render(<App />)
