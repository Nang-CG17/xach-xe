import { LoaderCircle, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '../../ui/Button'
import type { RoomLink } from './useRoomLink'

interface Props {
  link: RoomLink
  /** Nói tiếp phải làm gì khi chưa nối được. */
  children: ReactNode
  /** Đường lui, nằm cạnh nút thử lại. */
  action?: ReactNode
}

/** Đang nối hoặc chưa nối được phòng. Nối được rồi thì không hiện gì. */
export function LinkStatus({ link: { state, retry }, children, action }: Props) {
  return (
    <div role="status" className="empty:hidden">
      {state === 'connecting' ? (
        <p className="flex items-center gap-2 text-ink-soft">
          <LoaderCircle size={20} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
          Đang nối phòng
        </p>
      ) : null}
      {state === 'down' ? (
        <div className="space-y-3 rounded-card border-2 border-warn bg-surface p-4">
          <p className="flex items-start gap-2 font-semibold">
            <WifiOff size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
            Chưa nối được phòng.
          </p>
          {children}
          <div className={`grid gap-2 ${action ? 'grid-cols-2' : ''}`}>
            <Button variant="secondary" onClick={retry}>
              Thử lại
            </Button>
            {action}
          </div>
        </div>
      ) : null}
    </div>
  )
}
