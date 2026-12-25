import { ChevronDown, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fmtDay, fmtTime } from '../../lib/time'
import type { Keo } from '../../types'
import { planPath } from '../itinerary/plan'

interface Props {
  /** Các kèo đã chốt, gần nhất đứng trước. */
  keos: Keo[]
  now: number
}

/** Lối vào lịch trình của các kèo đã chốt. Nhiều kèo thì chỉ bày cái gần nhất. */
export function NextPlans({ keos, now }: Props) {
  const [first, ...rest] = keos
  if (!first) return null
  return (
    <section aria-label="Kèo đã chốt" className="space-y-2">
      <PlanLink keo={first} now={now} />
      {rest.length > 0 ? (
        <details className="group">
          <summary className="press flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
            Còn {rest.length} kèo đã chốt nữa
            <ChevronDown size={24} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <ul className="space-y-2">
            {rest.map((k) => (
              <li key={planPath(k)}>
                <PlanLink keo={k} now={now} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  )
}

function PlanLink({ keo, now }: { keo: Keo; now: number }) {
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
