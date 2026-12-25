import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { fmtDayShort } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import type { Keo, SavedKeo } from '../../types'
import { Button } from '../../ui/Button'
import { revealOnShow } from '../../ui/focus'
import { isSame } from '../itinerary/plan'
import { toConfirm } from './stamp'

export const stampPath = (keo: Keo): string => `/dong-dau/keo/${encodeURIComponent(keo.id)}/${keo.start}`

/** Kèo đã qua giờ về: hỏi có đi không. Mỗi lần chỉ hỏi một kèo, trả lời xong mới tới kèo khác. */
export function ConfirmTrip() {
  const navigate = useNavigate()
  const now = useNow()
  const plans = useUser((s) => s.data.plans)
  const visits = useUser((s) => s.data.visits)
  const spots = useCatalog((s) => s.spots)
  const loaded = useCatalog((s) => s.status === 'ready')
  const [skipped, setSkipped] = useState<Keo | null>(null)
  const update = useUser((s) => s.update)
  // Kho chưa nạp xong thì cứ hỏi, để lời nhắc không nhảy ra đẩy trang xuống.
  const [keo] = toConfirm({ plans, visits }, now, (id) => !loaded || spots.has(id))
  const mark = (which: Keo, status: SavedKeo['status']) =>
    update((d) => ({ plans: d.plans.map((p) => (isSame(p.keo, which) ? { ...p, status } : p)) }))

  if (skipped) {
    return (
      <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
        <p className="flex-1">Rồi, không nhắc kèo {skipped.title} nữa.</p>
        <Button
          ref={revealOnShow}
          variant="secondary"
          onClick={() => {
            mark(skipped, 'planned')
            setSkipped(null)
          }}
        >
          Hoàn tác
        </Button>
      </div>
    )
  }
  if (!keo) return null
  return (
    <section aria-labelledby="di-chua" className="space-y-3 rounded-card border-2 border-ink bg-surface p-4">
      <div>
        <h2 id="di-chua" className="text-title font-semibold text-balance">
          Đi {keo.title} chưa?
        </h2>
        <p className="text-ink-soft tabular-nums">
          Kèo hôm {fmtDayShort(keo.start).toLowerCase()}. Đi rồi thì đóng dấu vào hộ chiếu nha.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            mark(keo, 'skipped')
            setSkipped(keo)
          }}
        >
          Không đi
        </Button>
        <Button variant="secondary" className="border-ink! bg-ink! text-bg!" onClick={() => navigate(stampPath(keo))}>
          Đi rồi
        </Button>
      </div>
    </section>
  )
}
