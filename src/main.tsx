import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { reloadOnNewVersion } from './app/newVersion'
import { catalogStore } from './store/catalog'
import { catchInstall } from './store/install'
import { restoreTheme } from './store/theme'
import { linkTabs, userStore } from './store/user'

reloadOnNewVersion()
catchInstall()
restoreTheme()
void userStore.getState().load()
linkTabs()
void catalogStore.getState().load()

const root = document.getElementById('root')
if (!root) throw new Error('Thiếu thẻ #root trong index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
