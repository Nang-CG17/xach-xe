import { SlowNotice } from './SlowNotice'

/** Khung xương lúc trang đang tải. Chỉ hiện sau 300ms để không chớp. */
export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <SlowNotice />
      <div aria-hidden="true" className="skeleton-delay space-y-4">
        <div className="h-9 w-2/3 rounded-control bg-line" />
        <div className="h-32 rounded-card bg-line" />
        <div className="h-32 rounded-card bg-line" />
      </div>
    </div>
  )
}
