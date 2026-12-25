import type { Place, PlaceEvent } from '../../types'

/** "tháng 11 đến tháng 4", "tháng 3, tháng 7". Dải vắt qua năm mới vẫn gộp thành một. */
export function monthsText(months: number[]): string {
  const set = new Set(months)
  if (set.size >= 12) return 'quanh năm'
  const next = (m: number) => (m % 12) + 1
  const prev = (m: number) => ((m + 10) % 12) + 1
  return [...set]
    .filter((m) => !set.has(prev(m)))
    .sort((a, b) => a - b)
    .map((from) => {
      let to = from
      while (set.has(next(to))) to = next(to)
      return from === to ? `tháng ${from}` : `tháng ${from} đến tháng ${to}`
    })
    .join(', ')
}

/** 2026-04 thành 04/2026, 2026-12-26 thành 26/12/2026. */
const flip = (date: string) => date.split('-').reverse().join('/')

/** Thông tin này ở đâu ra, cũ mới thế nào. */
export function sourceText(p: Place, event: PlaceEvent | null): string {
  if (p.custom) return 'Chỗ này do bạn tự thêm, chỉ có trên máy này.'
  const when = p.srcDate ? `Thông tin theo bài viết ${flip(p.srcDate)}` : 'Thông tin theo bài viết trên mạng'
  const checked =
    (event?.checkedAt ?? p.checkedAt) ? `, mình kiểm tra lại ngày ${flip(event?.checkedAt ?? p.checkedAt ?? '')}` : ''
  return `${when}${checked}. Giá và giờ có thể đã đổi.`
}
