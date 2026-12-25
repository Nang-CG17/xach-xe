import { Navigation } from 'lucide-react'
import { isPhone } from '../../lib/device'
import { directionsUrl } from '../../lib/gmaps'
import { hoursFor } from '../../lib/hours'
import { fmtAbout, fmtCost, fmtDuration, HOUR } from '../../lib/time'
import type { Spot } from '../../store/catalog'
import type { Stop } from '../../types'
import { ButtonLink } from '../../ui/ButtonLink'
import { CATS } from '../../ui/cat'

interface Props {
  stop: Stop
  spot: Spot | undefined
  order: number
  /** Số tiếng trống trước chặng này, 0 là đi liền. */
  gap: number
}

/** Một chặng: ghé lúc nào, ở đâu, giá bao nhiêu, có gì cần để ý. */
export function StopItem({ stop, spot, order, gap }: Props) {
  const url = spot ? directionsUrl([spot], isPhone(navigator)) : null
  // Sự kiện không có trường giờ nghỉ, buổi đẹp: thiếu giờ thì coi như chưa chắc.
  const sure = spot ? ('best' in spot ? hoursFor(spot).sure : spot.open !== null) : true
  return (
    <li className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-bg tabular-nums">
        {order}
      </span>
      <div className="min-w-0 flex-1 space-y-1 pb-2">
        {gap >= 1 ? (
          <p className="text-ink-soft">
            Trước đó trống khoảng {fmtDuration(Math.round(gap * 2) / 2)}: nghỉ ngơi, kiếm gì ăn.
          </p>
        ) : null}
        <p className="font-semibold tabular-nums">
          {fmtAbout(stop.arrive)} đến {fmtAbout(stop.arrive + stop.stay * HOUR)}
        </p>
        <h3 className="text-title font-semibold">{spot?.name ?? 'Chỗ này không còn trong danh sách'}</h3>
        {spot ? (
          <>
            <p className="text-ink-soft tabular-nums">
              {CATS[spot.cat].label} · {fmtCost(spot.cost)}
            </p>
            <p>{spot.address ?? spot.area}</p>
            {sure ? null : <p className="text-warn">Giờ mở cửa chưa chắc, coi Google Maps trước khi đi nha.</p>}
            {spot.tips ? <p className="text-ink-soft">{spot.tips}</p> : null}
            {url ? (
              <ButtonLink variant="secondary" href={url} className="mt-2">
                <Navigation size={20} aria-hidden="true" />
                Chỉ đường<span className="sr-only"> tới {spot.name} bằng Google Maps</span>
              </ButtonLink>
            ) : null}
          </>
        ) : null}
      </div>
    </li>
  )
}
