import { useEffect, useState } from 'react'
import { useCatalog } from '../store/catalog'
import { Button } from './Button'

const SLOW_MS = 8000

/** Khung xương lúc trang đang tải. Chỉ hiện sau 300ms để không chớp, lâu quá thì nói thật và cho thử lại. */
export function PageSkeleton() {
  const load = useCatalog((s) => s.load)
  const [slow, setSlow] = useState(false)
  const [tries, setTries] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: bấm thử lại thì đếm lại từ đầu
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS)
    return () => clearTimeout(timer)
  }, [tries])
  return (
    <div className="space-y-4">
      <div role="status">
        {slow ? (
          <div className="space-y-3 rounded-card border border-line bg-surface p-4">
            <p>Mạng đang chậm, mình vẫn đang ráng tải. Bạn chờ thêm chút hoặc thử lại nha.</p>
            <Button
              variant="secondary"
              onClick={() => {
                setSlow(false)
                setTries(tries + 1)
                void load()
              }}
            >
              Thử lại
            </Button>
          </div>
        ) : (
          <span className="sr-only">Đang mở trang</span>
        )}
      </div>
      <div aria-hidden="true" className="skeleton-delay space-y-4">
        <div className="h-9 w-2/3 rounded-control bg-line" />
        <div className="h-32 rounded-card bg-line" />
        <div className="h-32 rounded-card bg-line" />
      </div>
    </div>
  )
}
