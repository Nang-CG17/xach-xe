import { AREAS, haversine } from '../../lib/geo'
import type { Home, LatLng } from '../../types'

/** Xa hơn mức này thì kho địa điểm không còn hợp để đi về trong ngày. */
const MAX_KM = 60

/** Đặt tên cho vị trí hiện tại theo khu gần nhất. Null khi đang ở quá xa Sài Gòn. */
export function homeFromPosition(at: LatLng): Home | null {
  let best = { name: '', km: Number.POSITIVE_INFINITY }
  for (const a of AREAS) {
    const km = haversine(at, a)
    if (km < best.km) best = { name: a.name, km }
  }
  if (best.km > MAX_KM) return null
  // Làm tròn cỡ 100 m: đủ để tính đường, không giữ đúng số nhà.
  const round = (x: number) => Math.round(x * 1000) / 1000
  return { label: `Gần ${best.name}`, lat: round(at.lat), lng: round(at.lng) }
}
