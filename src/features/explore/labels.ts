import { parseDay } from '../../engine/context'
import { openState } from '../../lib/hours'
import { DAY, fmtDayShort, fmtHour } from '../../lib/time'
import type { Destination, Place, PlaceEvent } from '../../types'
import { CATS } from '../../ui/cat'
import { type Filter, NO_FILTER, type Range } from './filter'

export type Tone = 'ok' | 'warn' | 'danger' | 'soft'

/** Màu chỉ để nhấn thêm, chữ tự nó đã đủ nghĩa. */
export const TONE: Record<Tone, string> = {
  ok: 'text-ok',
  warn: 'text-warn',
  danger: 'text-danger',
  soft: 'text-ink-soft',
}

const dayMonth = (ms: number) => new Date(ms).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' })

/** Giờ này ghé được không, nói một câu ngắn. */
export function openLabel(p: Place, event: PlaceEvent | null, now: number): { text: string; tone: Tone } {
  if (event) {
    const [from, to] = [parseDay(event.start), parseDay(event.end)]
    if (now >= to + DAY) return { text: 'Đã diễn ra xong', tone: 'danger' }
    if (now >= from) return { text: `Đang diễn ra, tới ${dayMonth(to)}`, tone: 'ok' }
    return {
      text: from === to ? fmtDayShort(from) : `Từ ${dayMonth(from)} đến ${dayMonth(to)}`,
      tone: 'soft',
    }
  }
  if (p.closed) return { text: 'Đã đóng cửa hẳn', tone: 'danger' }
  const o = openState(p, now)
  switch (o.state) {
    case 'unknown':
      return { text: 'Chưa rõ giờ mở cửa', tone: 'soft' }
    case 'all-day':
      return { text: 'Mở cả ngày', tone: 'ok' }
    case 'day-off':
      return { text: 'Hôm nay nghỉ', tone: 'danger' }
    case 'open':
      return { text: `Đang mở, tới ${fmtHour(o.at)}`, tone: 'ok' }
    case 'closing':
      return { text: `Sắp đóng, ${fmtHour(o.at)}`, tone: 'warn' }
    case 'closed':
      return { text: `Đang đóng, ${fmtHour(o.at)} mở`, tone: 'danger' }
  }
}

export const RANGES: { value: Range; label: string }[] = [
  { value: 'any', label: 'Đâu cũng được' },
  { value: '5', label: 'Trong 5 km' },
  { value: '10', label: 'Trong 10 km' },
  { value: 'hcm', label: 'Trong thành phố' },
  { value: 'near', label: 'Đi về trong ngày' },
  { value: 'far', label: 'Xa, ngủ lại' },
]

export const INDOORS: { value: Filter['indoor']; label: string }[] = [
  { value: 'any', label: 'Sao cũng được' },
  { value: 'in', label: 'Trong nhà' },
  { value: 'out', label: 'Ngoài trời' },
]

export const MINES: { value: Filter['mine']; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'wish', label: 'Muốn đi' },
  { value: 'custom', label: 'Mình tự thêm' },
  { value: 'hidden', label: 'Đã ẩn' },
]

const labelOf = <T extends string>(list: { value: T; label: string }[], value: T) =>
  list.find((x) => x.value === value)?.label ?? value

/** Từng điều kiện đang bật, kèm cách bỏ đúng điều kiện đó. */
export function activeFilters(
  f: Filter,
  dests: ReadonlyMap<string, Destination>,
): { key: string; label: string; off: Partial<Filter> }[] {
  const out = f.cats.map((c) => ({
    key: c as string,
    label: CATS[c].label,
    off: { cats: f.cats.filter((x) => x !== c) } as Partial<Filter>,
  }))
  const add = (key: 'area' | 'range' | 'indoor' | 'openNow' | 'mine', label: string) => {
    if (f[key] !== NO_FILTER[key]) out.push({ key, label, off: { [key]: NO_FILTER[key] } })
  }
  add('range', labelOf(RANGES, f.range))
  add('area', f.area.startsWith('d:') ? (dests.get(f.area.slice(2))?.name ?? 'Vùng xa') : f.area)
  add('indoor', labelOf(INDOORS, f.indoor))
  add('openNow', 'Đang mở cửa')
  add('mine', labelOf(MINES, f.mine))
  return out
}
