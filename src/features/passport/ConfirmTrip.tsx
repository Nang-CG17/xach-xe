import { useNavigate } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { fmtDayShort } from '../../lib/time'
import { useUser } from '../../store/user'
import type { Keo } from '../../types'
import { Button } from '../../ui/Button'
import { isSame } from '../itinerary/plan'
import { toConfirm } from './stamp'

export const stampPath = (keo: Keo): string => `/dong-dau/keo/${encodeURIComponent(keo.id)}/${keo.start}`

/** Kèo đã qua giờ về: hỏi có đi không. Mỗi lần chỉ hỏi một kèo, trả lời xong mới tới kèo khác. */
export function ConfirmTrip() {
  const navigate = useNavigate()
  const now = useNow()
  const plans = useUser((s) => s.data.plans)
  const update = useUser((s) => s.update)
  const [keo] = toConfirm(plans, now)
  if (!keo) return null
  const skip = () => {
    update({ plans: plans.map((p) => (isSame(p.keo, keo) ? { ...p, status: 'skipped' } : p)) })
  }
  return (
    <section aria-labelledby="di-chua" className="space-y-3 rounded-card border-2 border-ink bg-surface p-4">
      <div>
        <h2 id="di-chua" className="text-title font-semibold text-balance">
          Đi {keo.title} chưa?
        </h2>
        <p className="text-ink-soft tabular-nums">
          Kèo {fmtDayShort(keo.start)}. Đi rồi thì đóng dấu vào hộ chiếu nha.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={skip}>
          Không đi
        </Button>
        <Button variant="secondary" className="border-ink" onClick={() => navigate(stampPath(keo))}>
          Đi rồi
        </Button>
      </div>
    </section>
  )
}
