import type { Place, Visit } from '../../types'

/**
 * Chụp lại thông tin của chỗ lúc đóng dấu. Sự kiện hết hạn bị gỡ khỏi kho, chỗ tự thêm có thể bị xoá:
 * hộ chiếu vẫn phải đọc được.
 */
export const snapshot = ({ name, cat, area, region, dest, lat, lng }: Place): Visit['place'] => ({
  name,
  cat,
  area,
  region,
  dest,
  lat,
  lng,
})

/** Cũ nhất đứng trước. */
export const byTime = (visits: Visit[]): Visit[] => [...visits].sort((a, b) => a.at - b.at)

/** Số lần nhiều nhất mà một giá trị lặp lại. */
export function mostRepeated(keys: (string | number)[]): number {
  const count = new Map<string | number, number>()
  for (const k of keys) count.set(k, (count.get(k) ?? 0) + 1)
  return Math.max(0, ...count.values())
}
