import type { LatLng } from '../types'

const R = 6371

/** Khoảng cách đường chim bay (km). */
export function haversine(a: LatLng, b: LatLng): number {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const la1 = (a.lat * Math.PI) / 180
  const la2 = (b.lat * Math.PI) / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Đường thực tế dài hơn đường chim bay khoảng 30% trong đô thị. */
export const ROAD_FACTOR = 1.3

/** Quãng đường chạy xe ước tính (km). */
export function roadKm(a: LatLng, b: LatLng): number {
  return haversine(a, b) * ROAD_FACTOR
}

/**
 * Số phút chạy xe máy ước tính cho một quãng đường (km).
 * Trong phố chạy chậm vì đèn đỏ và kẹt xe; đường dài thì nhanh dần.
 */
export function rideMinutes(km: number): number {
  if (km <= 0) return 0
  let hours = 0
  let from = 0
  for (const [to, speed] of SPEEDS) {
    if (km <= from) break
    hours += (Math.min(km, to) - from) / speed
    from = to
  }
  return Math.round(hours * 60) + PARKING_MIN
}

/** [tới km thứ mấy, tốc độ km/h của đoạn đó]. */
const SPEEDS: [number, number][] = [
  [8, 22],
  [20, 30],
  [50, 36],
  [Number.POSITIVE_INFINITY, 42],
]
/** Dắt xe ra, gửi xe. */
const PARKING_MIN = 4

export const HCM_CENTER: LatLng = { lat: 10.7769, lng: 106.7009 }

/** Các khu vực quen gọi (tên quận huyện cũ) kèm toạ độ trung tâm, để chọn nơi ở nhanh. */
export const AREAS: { name: string; lat: number; lng: number }[] = [
  { name: 'Quận 1', lat: 10.7757, lng: 106.7004 },
  { name: 'Quận 2 (Thảo Điền, An Phú)', lat: 10.7873, lng: 106.7498 },
  { name: 'Quận 3', lat: 10.7843, lng: 106.6844 },
  { name: 'Quận 4', lat: 10.7578, lng: 106.7013 },
  { name: 'Quận 5', lat: 10.754, lng: 106.6634 },
  { name: 'Quận 6', lat: 10.7481, lng: 106.6352 },
  { name: 'Quận 7', lat: 10.734, lng: 106.7216 },
  { name: 'Quận 8', lat: 10.724, lng: 106.6286 },
  { name: 'Quận 9', lat: 10.8428, lng: 106.8287 },
  { name: 'Quận 10', lat: 10.7746, lng: 106.6679 },
  { name: 'Quận 11', lat: 10.763, lng: 106.65 },
  { name: 'Quận 12', lat: 10.8672, lng: 106.6413 },
  { name: 'Bình Thạnh', lat: 10.8106, lng: 106.7091 },
  { name: 'Gò Vấp', lat: 10.8387, lng: 106.6653 },
  { name: 'Phú Nhuận', lat: 10.7992, lng: 106.68 },
  { name: 'Tân Bình', lat: 10.8015, lng: 106.6526 },
  { name: 'Tân Phú', lat: 10.7901, lng: 106.6282 },
  { name: 'Bình Tân', lat: 10.7653, lng: 106.6032 },
  { name: 'Thủ Đức', lat: 10.8494, lng: 106.7537 },
  { name: 'Nhà Bè', lat: 10.6953, lng: 106.7049 },
  { name: 'Bình Chánh', lat: 10.6874, lng: 106.5939 },
  { name: 'Hóc Môn', lat: 10.8864, lng: 106.5922 },
  { name: 'Củ Chi', lat: 10.9733, lng: 106.4932 },
  { name: 'Cần Giờ', lat: 10.4114, lng: 106.9547 },
  { name: 'Dĩ An', lat: 10.9086, lng: 106.77 },
  { name: 'Thuận An', lat: 10.9247, lng: 106.7135 },
  { name: 'Thủ Dầu Một', lat: 10.9804, lng: 106.6519 },
  { name: 'Biên Hòa', lat: 10.9574, lng: 106.8427 },
]

/** Bộ sinh số ngẫu nhiên có hạt giống, để cùng một yêu cầu cho ra cùng một bộ kèo. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
