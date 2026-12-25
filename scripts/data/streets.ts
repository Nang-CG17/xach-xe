// Suy ra vị trí một số nhà từ các số nhà đã có trên cùng con đường (OpenStreetMap, hỏi qua Overpass).

import { haversine } from '../../src/lib/geo.ts'
import type { LatLng } from '../../src/types.ts'
import { cleanStreet, parseAddress } from './match.ts'

export interface House extends LatLng {
  num: number
  street: string
}

/** Hai số nhà kẹp hai bên phải gần nhau cỡ này thì điểm suy ra mới chắc lệch dưới 300 m. */
const MAX_SPAN_KM = 0.5
/** Chỉ có số nhà ở một phía thì chỉ nhận khi số lệch ít. */
const ONE_SIDE_GAP = 20

export interface HouseMatch extends LatLng {
  label: string
}

/** Số nhà lẻ một bên, chẵn một bên, nên ưu tiên cùng tính chẵn lẻ. */
export function placeOnStreet(num: number, houses: House[]): HouseMatch | null {
  const same = houses.filter((h) => h.num % 2 === num % 2)
  return between(num, same) ?? between(num, houses)
}

function between(num: number, houses: House[]): HouseMatch | null {
  const below = houses.filter((h) => h.num <= num)
  const above = houses.filter((h) => h.num >= num)
  const loNum = Math.max(...below.map((h) => h.num))
  const hiNum = Math.min(...above.map((h) => h.num))
  // Một số nhà có thể được vẽ nhiều lần, có điểm vẽ nhầm chỗ: lấy cặp gần nhau nhất.
  let best: { lo: House; hi: House; km: number } | null = null
  for (const lo of below.filter((h) => h.num === loNum)) {
    for (const hi of above.filter((h) => h.num === hiNum)) {
      const km = haversine(lo, hi)
      if (!best || km < best.km) best = { lo, hi, km }
    }
  }
  if (best) {
    const { lo, hi, km } = best
    if (km > MAX_SPAN_KM) return null
    const t = hi.num === lo.num ? 0 : (num - lo.num) / (hi.num - lo.num)
    return {
      lat: lo.lat + (hi.lat - lo.lat) * t,
      lng: lo.lng + (hi.lng - lo.lng) * t,
      label: lo.num === hi.num ? `số ${lo.num}` : `giữa số ${lo.num} và ${hi.num}`,
    }
  }
  const one = [...below, ...above].sort((x, y) => Math.abs(x.num - num) - Math.abs(y.num - num))[0]
  if (!one || Math.abs(one.num - num) > ONE_SIDE_GAP) return null
  return { lat: one.lat, lng: one.lng, label: `gần số ${one.num}` }
}

interface OverpassElement {
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags: Record<string, string>
}

export function parseHouses(elements: OverpassElement[]): House[] {
  return elements.flatMap((e) => {
    const lat = e.lat ?? e.center?.lat
    const lng = e.lon ?? e.center?.lon
    const street = e.tags['addr:street']
    const addr = parseAddress(`${e.tags['addr:housenumber']} ${street}`)
    return lat && lng && street && addr ? [{ lat, lng, num: addr.num, street: cleanStreet(street) }] : []
  })
}
