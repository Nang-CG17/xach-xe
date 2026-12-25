import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PageSkeleton } from '../ui/PageSkeleton'
import { BottomNav } from './BottomNav'
import { ErrorBoundary } from './ErrorBoundary'
import { OfflineBar } from './OfflineBar'
import { SaveWarning } from './SaveWarning'

/** Khung chung: dải báo mất mạng, nội dung trang, thanh điều hướng dưới. */
export function Layout() {
  const { pathname } = useLocation()
  // biome-ignore lint/correctness/useExhaustiveDependencies: sang trang khác thì bắt đầu từ đầu trang
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="min-h-dvh pt-safe">
      <OfflineBar />
      <SaveWarning />
      <main className="mx-auto w-full max-w-app px-4 pt-6 pb-nav">
        {/* key theo đường dẫn: một trang hỏng thì sang trang khác vẫn dùng được. */}
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <BottomNav />
    </div>
  )
}
