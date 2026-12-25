import { countUnpriced, sumCost } from '../../engine/score'
import { encodeKeo, type SharedKeo } from '../../lib/share'
import type { Spot } from '../../store/catalog'
import type { Destination, Keo } from '../../types'

/**
 * Dựng lại kèo từ link: tên, giá lấy từ dữ liệu trên máy người nhận.
 * Quãng đường để 0 vì link không cho biết người gửi ở đâu. Null khi có chỗ máy này không biết.
 */
export function restoreKeo(
  shared: SharedKeo,
  spots: ReadonlyMap<string, Spot>,
  dests: ReadonlyMap<string, Destination>,
): Keo | null {
  const id = shared.id.slice(2)
  const places = shared.stops.flatMap((s) => spots.get(s.placeId) ?? [])
  const dest = shared.kind === 'city' ? undefined : dests.get(id)
  const title = shared.kind === 'city' ? spots.get(id)?.name : dest?.name
  if (!title || places.length !== shared.stops.length) return null
  const areas = [...new Set(places.map((p) => p.area))].slice(0, 2).join(' · ')
  const subtitle = { city: areas, trip: 'Đi về trong ngày', overnight: '2 ngày 1 đêm' }[shared.kind]
  return {
    ...shared,
    destId: dest?.id ?? null,
    title,
    subtitle,
    km: 0,
    rideMin: 0,
    cost: sumCost(places),
    unpriced: countUnpriced(places),
    weather: null,
    reasons: [],
    score: 0,
  }
}

/** Link mở được trên máy khác. Bỏ phần ?... để không mang theo tham số thử. */
export function shareUrl(keo: Keo, page: Pick<Location, 'origin' | 'pathname'>): string | null {
  const code = encodeKeo(keo)
  return code ? `${page.origin}${page.pathname}#/k/${code}` : null
}
