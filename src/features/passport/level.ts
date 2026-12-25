import type { Visit } from '../../types'
import { byTime } from './visit'

const FIRST = 10
const AGAIN = 5
const FAR_BONUS = { hcm: 0, near: 10, far: 20 }
const EXTRA = 2
const CHALLENGE = 20

/** Điểm của cả hộ chiếu. Chỗ mới được nhiều hơn chỗ quen, đi xa được thêm, có ảnh hay ghi chú thì thêm chút. */
export function totalPoints(visits: Visit[], challenges: number): number {
  const seen = new Set<string>()
  let sum = challenges * CHALLENGE
  for (const v of byTime(visits)) {
    sum += seen.has(v.placeId) ? AGAIN : FIRST + FAR_BONUS[v.place.region]
    sum += (v.hasPhoto ? EXTRA : 0) + (v.note ? EXTRA : 0)
    seen.add(v.placeId)
  }
  return sum
}

export const LEVELS: { name: string; from: number }[] = [
  { name: 'Mới dắt xe', from: 0 },
  { name: 'Quen đường', from: 50 },
  { name: 'Rành hẻm', from: 150 },
  { name: 'Dân chơi hệ xe máy', from: 300 },
  { name: 'Phượt có nghề', from: 600 },
  { name: 'Thổ địa', from: 1000 },
]

export interface Level {
  /** Bắt đầu từ 1. */
  rank: number
  name: string
  /** Còn bao nhiêu điểm nữa lên cấp, null khi đã ở cấp cao nhất. */
  left: number | null
  /** Đã đi được bao nhiêu phần của cấp này, 0 đến 1. */
  progress: number
}

export function levelOf(points: number): Level {
  const i = LEVELS.findLastIndex((l) => points >= l.from)
  const [cur, next] = [LEVELS[i], LEVELS[i + 1]]
  const from = cur?.from ?? 0
  return {
    rank: i + 1,
    name: cur?.name ?? '',
    left: next ? next.from - points : null,
    progress: next ? (points - from) / (next.from - from) : 1,
  }
}
