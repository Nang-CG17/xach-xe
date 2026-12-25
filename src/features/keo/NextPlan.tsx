import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fmtDay, fmtTime } from '../../lib/time'
import type { Keo } from '../../types'
import { planPath } from '../itinerary/plan'

/** Lối tắt vào lịch trình của kèo đã chốt gần nhất. */
export function NextPlan({ keo, now }: { keo: Keo; now: number }) {
  return (
    <Link
      to={planPath(keo)}
      className="press flex items-center justify-between gap-3 rounded-card border-2 border-ink bg-surface p-4"
    >
      <span>
        <span className="block text-small font-medium text-ink-soft">Kèo đã chốt</span>
        <span className="block text-title font-semibold">{keo.title}</span>
        <span className="block tabular-nums">
          {keo.start > now ? `${fmtDay(keo.start, now)}, đi lúc ${fmtTime(keo.start)}` : 'Đang đi'}
        </span>
      </span>
      <ChevronRight size={24} aria-hidden="true" className="shrink-0" />
    </Link>
  )
}
