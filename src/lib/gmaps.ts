import type { Place } from '../types'
import { fold } from './query'

type Target = Pick<Place, 'name' | 'address' | 'area' | 'region'>

/** Trình duyệt điện thoại chỉ nhận tối đa 3 điểm giữa, cộng điểm đến là 4. */
export const MAX_LEG = 4

/** Lời tả đường trong địa chỉ, có ích cho người đọc nhưng làm Google Maps tìm sai. */
const VAGUE = /(^|\s)(cách|khoảng|gần|đoạn|đối diện|quanh|dọc|nhìn|hướng)(\s|$)/i

const plain = (s: string) =>
  s
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+cũ(?=\s*(,|$))/g, '')
    .trim()

/** Câu tìm trên Google Maps: tên và địa chỉ, không dùng toạ độ vì toạ độ chỉ là ước lượng. */
export function placeQuery(p: Target): string {
  const parts = [plain(p.name)]
  for (const part of plain(p.address ?? '').split(/\s*,\s*/)) if (part && !VAGUE.test(part)) parts.push(part)
  const area = plain(p.area)
  if (!fold(parts.slice(1).join(' ')).includes(fold(area))) parts.push(area)
  if (p.region === 'hcm') parts.push('TP.HCM')
  return parts.join(', ')
}

/**
 * Chỉ đường từ vị trí hiện tại, đi lần lượt qua các chỗ. Null khi không có chỗ nào.
 * Google Maps trên máy tính không có đường xe máy ở Việt Nam, nên ở đó lấy đường ô tô né cao tốc.
 */
export function directionsUrl(places: Target[], phone: boolean): string | null {
  const route = places.slice(0, MAX_LEG)
  const last = route.at(-1)
  if (!last) return null
  const q = new URLSearchParams({ api: '1', destination: placeQuery(last) })
  q.set('travelmode', phone ? 'two-wheeler' : 'driving')
  if (!phone) q.set('avoid', 'highways,tolls')
  if (route.length > 1) q.set('waypoints', route.slice(0, -1).map(placeQuery).join('|'))
  return `https://www.google.com/maps/dir/?${q}`
}
