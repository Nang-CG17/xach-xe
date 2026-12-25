import { Link } from 'react-router-dom'
import { fmtCost, fmtKm } from '../../lib/time'
import { CATS } from '../../ui/cat'
import type { Item } from './filter'
import { openLabel, TONE } from './labels'
import { WishButton } from './WishButton'

interface Props {
  item: Item
  now: number
  /** Chưa chọn khu ở thì không có khoảng cách để hiện. */
  showKm: boolean
}

/** Một chỗ trong danh sách: đủ để quyết có xem kỹ hay không. */
export function PlaceCard({ item: { place: p, event, km }, now, showKm }: Props) {
  const { icon: Icon, label } = CATS[p.cat]
  const open = openLabel(p, event, now)
  return (
    <div className="flex items-start rounded-card border border-line bg-surface">
      <Link
        to={`/cho/${encodeURIComponent(p.id)}`}
        className="press flex min-w-0 flex-1 items-start gap-3 rounded-card py-4 pl-4 focus-visible:-outline-offset-4"
      >
        <Icon size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-deep" />
        <span className="min-w-0 space-y-1">
          <span className="block text-lead font-semibold">{p.name}</span>
          <span className="block text-ink-soft tabular-nums">
            {event ? 'Sự kiện' : label} · {p.area}
            {showKm ? ` · ${fmtKm(km)}` : ''}
          </span>
          <span className="flex flex-wrap gap-x-4 tabular-nums">
            <span className={TONE[open.tone]}>{open.text}</span>
            <span>{fmtCost(p.cost)}</span>
          </span>
        </span>
      </Link>
      <div className="p-1 pl-2">
        <WishButton id={p.id} name={p.name} />
      </div>
    </div>
  )
}
