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

type Timed = Pick<Place, 'open' | 'cat' | 'best'> & {
  hours?: string | null
  tags?: string[]
  indoor?: Place['indoor']
  dur?: number
}

const HIKE_TAG = /^(leo núi|trekking|leo bậc)/i
/** Không có giờ quy định thì cũng phải xuống núi trước khi tối. */
const HIKE_HOURS: [number, number] = [5, 16]

/** Leo núi, đi rừng: cắt ngắn giữa chừng là không tới nơi, và không được kéo sang tối. */
export function isHike(p: Pick<Place, 'cat'> & { tags?: string[]; indoor?: Place['indoor'] }): boolean {
  return p.cat === 'activity' && p.indoor === false && (p.tags ?? []).some((t) => HIKE_TAG.test(t))
}

/** Cắm trại là để ngủ lại, không ghép vào chuyến đi về trong ngày. */
export function isCamping(p: Pick<Place, 'cat'> & { tags?: string[]; indoor?: Place['indoor'] }): boolean {
  return p.cat === 'activity' && !isHike(p) && (p.tags ?? []).includes('cắm trại')
}

export interface Hours {
  open: [number, number]
  /** false: suy ra từ loại và buổi đẹp nhất, phải ghi "chưa chắc" cho người dùng thấy. */
  sure: boolean
}

export function hoursFor(p: Timed): Hours {
  if (p.open) return { open: p.open, sure: true }
  if (isHike(p)) return { open: HIKE_HOURS, sure: false }
  const spans = p.best.map((s) => SLOT_SPAN[s])
  if (p.cat !== 'food') spans.push(USUAL[p.cat])
  if (spans.length === 0) return { open: [10, 20], sure: false }
  return { open: [Math.min(...spans.map((s) => s[0])), Math.max(...spans.map((s) => s[1]))], sure: false }
}

const EPS = 0.01

const TWO_SPANS = /(\d{1,2}):(\d\d)[-–](\d{1,2}):(\d\d),\s*(\d{1,2}):(\d\d)[-–](\d{1,2}):(\d\d)/
const breaks = new Map<string, [number, number] | null>()

/** Giờ nghỉ giữa ngày, đọc từ câu giờ mở cửa dạng "07:30-11:30, 13:30-16:30". Null là mở suốt hoặc không rõ. */
export function breakOf({ open, hours }: Timed): [number, number] | null {
  if (!open || !hours) return null
  const key = `${open.join()}|${hours}`
  const known = breaks.get(key)
  if (known !== undefined) return known
  const n = TWO_SPANS.exec(hours)?.slice(1).map(Number)
  const at = (i: number) => (n?.[i] ?? 0) + (n?.[i + 1] ?? 0) / 60
  // Hai đầu phải khớp với giờ mở và đóng chung, không thì hai khoảng đó đang nói chuyện khác.
  const fits = n && Math.abs(at(0) - open[0]) < EPS && Math.abs(at(6) - open[1]) < EPS && at(2) < at(4)
  const out: [number, number] | null = fits ? [at(2), at(4)] : null
  breaks.set(key, out)
  return out
}

/** Ở lại được ít nhất 45 phút, hoặc 60% thời lượng dự kiến, thì mới coi là kịp. Leo núi thì phải gần đủ cả chuyến. */
export function minStay(p: Timed, stayH: number): number {
  if (isHike(p)) return (p.dur ?? stayH) * 0.8
  return Math.max(0.75, Math.min(stayH, 2) * 0.6)
}

/**
 * Tới lúc arriveMs rồi ở lại stayH tiếng thì chỗ này có đang mở không.
 * Giờ đóng nhỏ hơn giờ mở nghĩa là mở qua đêm: 1 giờ sáng thứ 3 vẫn tính là ca của thứ 2.
 */
export function isOpenAt(p: Timed & { closedDays?: number[] | null }, arriveMs: number, stayH: number): boolean {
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
  const leave = h + minStay(p, stayH)
  const rest = breakOf(p)
  if (rest && h < rest[1] - EPS && leave > rest[0] + EPS) return false
  return h >= open - EPS && leave <= end + EPS
}

/** Rút ngắn thời gian ở lại cho khỏi quá giờ đóng cửa. Giả định lúc arriveMs đang mở. */
export function clipStay(p: Timed, arriveMs: number, stayH: number): number {
  const [open, close] = hoursFor(p).open
  if (open === 0 && close >= 24) return stayH
  const h = hourOf(arriveMs)
  const rest = breakOf(p)
  const until = rest && h < rest[0] ? rest[0] : close
  const left = close < open && h >= open ? close + 24 - h : until - h
  return left > 0 ? Math.min(stayH, Math.round(left * 4) / 4 || 0.25) : stayH
}

export type OpenState =
  | { state: 'unknown' | 'all-day' | 'day-off' }
  /** at: giờ đóng cửa với open, closing; giờ mở cửa với closed. */
  | { state: 'open' | 'closing' | 'closed'; at: number }

/** Lúc này chỗ này đang mở hay đóng. Giờ suy đoán thì trả lời là chưa rõ. */
export function openState(p: Timed & { closedDays?: number[] | null }, now: number): OpenState {
  const { open: span, sure } = hoursFor(p)
  if (!sure) return { state: 'unknown' }
  const [open, close] = span
  const overnight = close < open
  let h = hourOf(now)
  let dayMs = now
  if (overnight && h < close) {
    h += 24
    dayMs -= DAY
  }
  if (p.closedDays?.includes(new Date(dayMs).getDay())) return { state: 'day-off' }
  if (open === 0 && close >= 24) return { state: 'all-day' }
  const end = overnight ? close + 24 : close
  if (h < open || h >= end) return { state: 'closed', at: open }
  const rest = breakOf(p)
  if (rest && h >= rest[0] && h < rest[1]) return { state: 'closed', at: rest[1] }
  const until = rest && h < rest[0] ? rest[0] : end
  return { state: until - h < 0.75 ? 'closing' : 'open', at: rest && h < rest[0] ? rest[0] : close }
}
