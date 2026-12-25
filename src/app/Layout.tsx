import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useWide } from '../lib/useWide'
import { PageSkeleton } from '../ui/PageSkeleton'
import { BottomNav } from './BottomNav'
import { ErrorBoundary } from './ErrorBoundary'
import { OfflineBar } from './OfflineBar'
import { SaveWarning } from './SaveWarning'
import { useFocusRescue } from './useFocusRescue'
import { useScrollMemory } from './useScrollMemory'

/** Khung chung: dải báo mất mạng, nội dung trang, thanh điều hướng dưới. */
export function Layout() {
  const { pathname } = useLocation()
  const wide = useWide()
  useScrollMemory()
  useFocusRescue()
  return (
    <div className="min-h-dvh pt-safe lg:pl-56">
      {/* Máy tính có thanh điều hướng bên trái nên bàn phím cũng gặp nó trước. */}
      {wide ? <BottomNav /> : null}
      <OfflineBar />
      <SaveWarning />
      {/* Trang có bản đồ bên phải gắn data-wide để được rộng ra. */}
      <main className="mx-auto w-full max-w-app px-4 pt-6 pb-nav lg:has-data-wide:max-w-6xl lg:has-data-wide:px-8">
        {/* key theo đường dẫn: một trang hỏng thì sang trang khác vẫn dùng được. */}
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      {wide ? null : <BottomNav />}
    </div>
  )
}
