import { isCamping, isOpenAt } from '../../lib/hours'
import { DAY, type DayOption, dayOption, dayOptions, startOfDay } from '../../lib/time'
import type { Ask, Keo, Place, Span, Who } from '../../types'
import { needsPart, type Quick, toAsk, whenOptions } from '../keo/quick'

/** Sự kiện dài ngày thì cũng chỉ bày ra chừng này ngày để chọn. */
const MAX_DAYS = 6

/** Những thời lượng hợp với chỗ này. Cắm trại thì phải ngủ lại. */
export function spansFor(p: Place): Span[] {
  if (p.dest === null || p.region === 'hcm') return ['short', 'half', 'day']
  if (p.region === 'far' || isCamping(p)) return ['overnight']
  return ['day', 'overnight']
}

/** Những ngày còn đi được của một sự kiện. from, to: đầu ngày đầu và đầu ngày cuối. */
export function eventDays(from: number, to: number, now: number): DayOption[] {
  const all: number[] = []
  // Cộng thêm nửa ngày rồi mới lấy đầu ngày, để đổi giờ mùa hè cũng không nhảy ngày.
  for (let t = Math.max(from, startOfDay(now)); t <= to; t = startOfDay(t + 1.5 * DAY)) all.push(t)
  const weekend = (t: number) => [0, 6].includes(new Date(t).getDay())
  const picked =
    all.length <= MAX_DAYS
      ? all
      : all.filter((t, i) => i === 0 || i === all.length - 1 || weekend(t)).slice(0, MAX_DAYS)
  return picked.map((t) => dayOption(t, now))
}

/** Chỗ có ngày nghỉ cố định thì chỉ bày những ngày nó mở. Mở suốt tuần thì dùng danh sách ngày thường. */
export function openDays(p: Place, now: number): DayOption[] | undefined {
  const off = p.closedDays ?? []
  if (off.length === 0) return undefined
  const isOn = (d: DayOption) => !off.includes(new Date(d.dayMs).getDay())
  const usual = dayOptions(now).filter(isOn)
  const week = Array.from({ length: 7 }, (_, i) => dayOption(startOfDay(now) + (i + 0.5) * DAY, now)).filter(isOn)
  const extra = week.filter((d) => !usual.some((u) => u.dayMs === d.dayMs))
  return [...usual, ...extra.slice(0, 4 - usual.length)].sort((a, b) => a.dayMs - b.dayMs)
}

/** Trong kèo có chỗ này, và lúc tới nơi thì nó mở. */
export function fits(keo: Keo, place: Place): boolean {
  const stop = keo.stops.find((s) => s.placeId === place.id)
  return stop !== undefined && isOpenAt(place, stop.arrive, stop.stay)
}

interface Where {
  place: Place
  spans: Span[]
  days: DayOption[] | undefined
  now: number
}

/** Dò các lựa chọn trên màn hình, trả về cái đầu tiên đi được. prefer: thời lượng hay chọn, thử trước. */
export function firstFit(
  { place, spans, days, now }: Where,
  who: Who,
  prefer: Span | undefined,
  build: (ask: Ask) => Keo | null,
): Ask | null {
  const order = [...spans].sort((a, b) => Number(b === prefer) - Number(a === prefer))
  for (const span of order) {
    for (const { value } of whenOptions(span, now, days)) {
      for (const part of ['morning', 'afternoon', 'evening'] as const) {
        const q: Quick = { span, when: value, part, who, moods: [], budget: null, text: '' }
        const ask = toAsk(q, now, days)
        const keo = build(ask)
        if (keo && fits(keo, place)) return ask
        if (!needsPart(q, now, days)) break
      }
    }
  }
  return null
}
