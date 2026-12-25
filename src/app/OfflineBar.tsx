import { WifiOff } from 'lucide-react'
import { useOnline } from '../lib/useOnline'

export function OfflineBar() {
  const online = useOnline()
  return (
    <div role="status">
      {online ? null : (
        <p className="flex items-center justify-center gap-2 border-b border-line bg-surface px-4 py-2 text-small font-medium">
          <WifiOff size={18} aria-hidden="true" className="shrink-0" />
          Đang mất mạng. Vẫn bốc kèo được, chỉ thiếu thời tiết và phòng chơi chung.
        </p>
      )}
    </div>
  )
}
