import { lazy } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { Layout } from './Layout'
import { NotFoundPage } from './NotFoundPage'
import { PAGES, TABS } from './routes'

// Bản build bỏ hẳn nhánh này nên trang thử không lên mạng.
const LabPage = import.meta.env.DEV ? lazy(() => import('../features/lab/LabPage')) : null

export function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            {[...TABS, ...PAGES].map(({ path, page: Page }) => (
              <Route key={path} path={path} element={<Page />} />
            ))}
            {LabPage ? <Route path="/lab" element={<LabPage />} /> : null}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  )
}
