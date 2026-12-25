import type { Cat, Place, Slot } from '../types'
import { DAY, hourOf } from './time'

const SLOT_SPAN: Record<Slot, [number, number]> = {
  'sang-som': [5, 8],
  sang: [8, 11],
  trua: [11, 14],
  chieu: [14, 17],
  'hoang-hon': [17, 18.5],
  toi: [18.5, 22],
  khuya: [22, 24],
}

/** Khung giờ thường gặp của từng loại, chỉ dùng khi dữ liệu không có giờ mở cửa. Quán ăn thì tuỳ bữa nên lấy theo buổi. */
const USUAL: Record<Exclude<Cat, 'food'>, [number, number]> = {
  cafe: [8, 21],
  culture: [8, 17],
  nature: [5.5, 18],
  activity: [8, 18],
  fun: [9, 21],
}

export interface Hours {
  open: [number, number]
  /** false: suy ra từ loại và buổi đẹp nhất, phải ghi "chưa chắc" cho người dùng thấy. */
  sure: boolean
}

export function hoursFor(p: Pick<Place, 'open' | 'cat' | 'best'>): Hours {
  if (p.open) return { open: p.open, sure: true }
  const spans = p.best.map((s) => SLOT_SPAN[s])
  if (p.cat !== 'food') spans.push(USUAL[p.cat])
  if (spans.length === 0) return { open: [10, 20], sure: false }
  return { open: [Math.min(...spans.map((s) => s[0])), Math.max(...spans.map((s) => s[1]))], sure: false }
}

const EPS = 0.01

/** Ở lại được ít nhất 45 phút, hoặc 60% thời lượng dự kiến, thì mới coi là kịp. */
function minStay(stayH: number): number {
  return Math.max(0.75, Math.min(stayH, 2) * 0.6)
}

/**
 * Tới lúc arriveMs rồi ở lại stayH tiếng thì chỗ này có đang mở không.
 * Giờ đóng nhỏ hơn giờ mở nghĩa là mở qua đêm: 1 giờ sáng thứ 3 vẫn tính là ca của thứ 2.
 */
export function isOpenAt(
  p: Pick<Place, 'open' | 'cat' | 'best'> & { closedDays?: number[] | null },
  arriveMs: number,
  stayH: number,
): boolean {
  const [open, close] = hoursFor(p).open
  const allDay = open === 0 && close >= 24
  const overnight = close < open
  let h = hourOf(arriveMs)
  let dayMs = arriveMs
  if (overnight && h < close) {
    h += 24
    dayMs -= DAY
  }
  if (p.closedDays?.includes(new Date(dayMs).getDay())) return false
  if (allDay) return true
  const end = overnight ? close + 24 : close
  return h >= open - EPS && h + minStay(stayH) <= end + EPS
}

/** Rút ngắn thời gian ở lại cho khỏi quá giờ đóng cửa. Giả định lúc arriveMs đang mở. */
export function clipStay(p: Pick<Place, 'open' | 'cat' | 'best'>, arriveMs: number, stayH: number): number {
  const [open, close] = hoursFor(p).open
  if (open === 0 && close >= 24) return stayH
  const h = hourOf(arriveMs)
  const left = close < open && h >= open ? close + 24 - h : close - h
  return left > 0 ? Math.min(stayH, Math.round(left * 4) / 4 || 0.25) : stayH
}
