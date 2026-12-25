import type { Slot, Span } from '../types'

export const HOUR = 3600_000
export const DAY = 24 * HOUR

/** Giờ địa phương dạng số thập phân (ví dụ 17.5 = 17:30). */
export function hourOf(ms: number): number {
  const d = new Date(ms)
  return d.getHours() + d.getMinutes() / 60
}

export function slotOf(ms: number): Slot {
  const h = hourOf(ms)
  if (h < 5) return 'khuya'
  if (h < 8) return 'sang-som'
  if (h < 11) return 'sang'
  if (h < 14) return 'trua'
  if (h < 17) return 'chieu'
  if (h < 18.5) return 'hoang-hon'
  if (h < 22) return 'toi'
  return 'khuya'
}

const SLOT_ORDER: Slot[] = ['sang-som', 'sang', 'trua', 'chieu', 'hoang-hon', 'toi', 'khuya']

export function slotDistance(a: Slot, b: Slot): number {
  return Math.abs(SLOT_ORDER.indexOf(a) - SLOT_ORDER.indexOf(b))
}

export const SLOT_LABEL: Record<Slot, string> = {
  'sang-som': 'sáng sớm',
  sang: 'buổi sáng',
  trua: 'buổi trưa',
  chieu: 'buổi chiều',
  'hoang-hon': 'lúc hoàng hôn',
  toi: 'buổi tối',
  khuya: 'về khuya',
}

/**
 * Địa điểm có mở cửa suốt khoảng [arrive, arrive + stayH] không.
 * open = [mở, đóng] theo giờ; đóng nhỏ hơn mở nghĩa là mở qua đêm.
 * Không rõ giờ (null) thì coi như mở.
 */
export function isOpenDuring(open: [number, number] | null, arriveMs: number, stayH: number): boolean {
  if (!open) return true
  const [o, c] = open
  if (o === 0 && c >= 24) return true
  const h = hourOf(arriveMs)
  // Cần ở lại được ít nhất 45 phút, hoặc 60% thời lượng dự kiến.
  const need = Math.max(0.75, Math.min(stayH, 2) * 0.6)
  if (c > o) {
    return h >= o - 0.01 && h + need <= c + 0.01
  }
  // Mở qua đêm, ví dụ [18, 2].
  const close = c + 24
  const hh = h < o ? h + 24 : h
  return hh >= o - 0.01 && hh + need <= close + 0.01
}

const WEEKDAY = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']

export function startOfDay(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function atHour(dayMs: number, hour: number): number {
  const d = new Date(startOfDay(dayMs))
  d.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0)
  return d.getTime()
}

export function fmtTime(ms: number): string {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function fmtDay(ms: number, now = Date.now()): string {
  const diff = Math.round((startOfDay(ms) - startOfDay(now)) / DAY)
  if (diff === 0) return 'Hôm nay'
  if (diff === 1) return 'Ngày mai'
  const d = new Date(ms)
  return `${WEEKDAY[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`
}

export function fmtDayShort(ms: number): string {
  const d = new Date(ms)
  return `${WEEKDAY[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`
}

export function fmtDate(ms: number): string {
  const d = new Date(ms)
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
}

export function fmtDuration(hours: number): string {
  const totalMin = Math.round(hours * 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m} phút`
  if (m === 0) return `${h} tiếng`
  return `${h} tiếng ${m}p`
}

export function fmtMinutes(min: number): string {
  return fmtDuration(min / 60)
}

/** Tiền, đơn vị nghìn đồng. */
export function fmtK(k: number): string {
  if (k === 0) return '0đ'
  if (k >= 1000) {
    const tr = k / 1000
    return `${tr % 1 === 0 ? tr : tr.toFixed(1).replace('.', ',')} triệu`
  }
  return `${Math.round(k)}k`
}

export function fmtCost(cost: [number, number] | null): string {
  if (!cost) return 'chưa rõ giá'
  const [lo, hi] = cost
  if (hi === 0) return 'Miễn phí'
  if (lo === hi) return `~${fmtK(lo)}`
  if (lo === 0) return `tới ${fmtK(hi)}`
  return `${fmtK(lo)} – ${fmtK(hi)}`
}

export function fmtKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`
  return `${Math.round(km)} km`
}

export interface DayOption {
  key: string
  label: string
  sub: string
  dayMs: number
}

/** Các ngày để chọn: hôm nay, mai, và hai ngày cuối tuần sắp tới. */
export function dayOptions(now = Date.now()): DayOption[] {
  const out: DayOption[] = []
  const seen = new Set<number>()
  const push = (ms: number) => {
    const s = startOfDay(ms)
    if (seen.has(s)) return
    seen.add(s)
    const d = new Date(s)
    out.push({
      key: String(s),
      label:
        fmtDay(s, now).startsWith('Thứ') || fmtDay(s, now).startsWith('Chủ') ? WEEKDAY[d.getDay()] : fmtDay(s, now),
      sub: `${d.getDate()}/${d.getMonth() + 1}`,
      dayMs: s,
    })
  }
  push(now)
  push(now + DAY)
  for (let i = 0; i < 8; i++) {
    const t = now + i * DAY
    const wd = new Date(t).getDay()
    if (wd === 6 || wd === 0) push(t)
    if (out.length >= 4) break
  }
  return out.sort((a, b) => a.dayMs - b.dayMs).slice(0, 4)
}

export type PartOfDay = 'now' | 'morning' | 'afternoon' | 'evening'

export const PART_LABEL: Record<PartOfDay, string> = {
  now: 'Ngay bây giờ',
  morning: 'Sáng',
  afternoon: 'Chiều',
  evening: 'Tối',
}

/** Quy đổi lựa chọn (ngày, buổi, rảnh bao lâu) thành giờ xuất phát. */
export function resolveStart(dayMs: number, part: PartOfDay, span: Span, now = Date.now()): number {
  const isToday = startOfDay(dayMs) === startOfDay(now)
  // Đi xa thì luôn xuất phát sớm.
  if (span === 'day' || span === 'overnight') {
    const early = atHour(dayMs, span === 'overnight' ? 6 : 6.5)
    if (isToday && now > early) {
      // Trễ rồi: nếu còn trước 9h thì đi ngay, không thì dời sang sáng mai.
      if (hourOf(now) < 9) return roundUp15(now + 20 * 60_000)
      return atHour(dayMs + DAY, span === 'overnight' ? 6 : 6.5)
    }
    return early
  }
  if (part === 'now' && isToday) return roundUp15(now + 15 * 60_000)
  const hour = part === 'morning' ? 8 : part === 'afternoon' ? 14.5 : part === 'evening' ? 18.5 : 9
  const t = atHour(dayMs, hour)
  if (isToday && t < now) return roundUp15(now + 15 * 60_000)
  return t
}

function roundUp15(ms: number): number {
  const q = 15 * 60_000
  return Math.ceil(ms / q) * q
}

/** Mã tuần dạng "2026-W52" (tuần bắt đầu từ thứ 2). */
export function weekKey(ms: number): string {
  const d = new Date(startOfDay(ms))
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day + 3)
  const firstThu = new Date(d.getFullYear(), 0, 4)
  const week = 1 + Math.round(((d.getTime() - firstThu.getTime()) / DAY - 3 + ((firstThu.getDay() + 6) % 7)) / 7)
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`
}

/** Thứ 2 đầu tuần chứa thời điểm ms. */
export function weekStart(ms: number): number {
  const d = new Date(startOfDay(ms))
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return d.getTime()
}
