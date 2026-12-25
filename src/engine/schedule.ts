import { rideMinutes, roadKm } from '../lib/geo'
import { clipStay, hoursFor, isCamping, isHike, isOpenAt, minStay } from '../lib/hours'
import { atHour, DAY, HOUR, startOfDay } from '../lib/time'
import { briefAt } from '../lib/weather'
import type { Ask, LatLng, Place, Slot, Stop } from '../types'
import type { Prep } from './context'
import { COOL_HOUR, isHarsh, type Scored, scorePlace } from './score'

const SLOT_HOUR: Record<Slot, number> = {
  'sang-som': 5.5,
  sang: 8,
  trua: 11.5,
  chieu: 14,
  'hoang-hon': 16.75,
  toi: 18.5,
  khuya: 21.5,
}

const SLOT_SEQ: Slot[] = ['sang-som', 'sang', 'trua', 'chieu', 'hoang-hon', 'toi', 'khuya']
const LUNCH = 11.75
// Trùng với giờ buổi tối bắt đầu, để quán chỉ bán tối mà chưa rõ giờ không bị coi là chưa mở.
const DINNER = 18.5

/** Chơi xong mà phải đợi lâu hơn mức này mới tới bữa tối thì thôi, về ăn sau. */
const MAX_WAIT_H = 2

export interface Leg {
  from: number
  to: number
  /** Nơi xuất phát trong ngày: tâm vùng hoặc điểm dừng cuối hôm trước. */
  origin: LatLng
  stayCap: number
  day?: 1 | 2
  /** Tới chỗ đó giờ đó thì phơi giữa mưa to hay nắng gắt. */
  harsh?: (p: Place, arrive: number) => boolean
}

/** Né mưa to, nắng gắt khi xếp lịch. Chỗ người dùng tự chọn thì vẫn giữ. */
export const harshIn = (P: Prep) => (p: Place, arrive: number) => {
  if (P.must.has(p.id)) return false
  // Leo núi mất nửa ngày: tới lúc 9 giờ mát mà đang leo thì đứng bóng, nên xét giờ giữa chuyến.
  const hours = isHike(p) ? p.dur : Math.min(p.dur, 2)
  const at = isHike(p) ? arrive + (hours / 2) * HOUR : arrive
  return isHarsh(p, at, briefAt(P.ctx.weather, p, arrive, arrive + hours * HOUR))
}

export interface Schedule {
  stops: Stop[]
  places: Place[]
  end: number
  km: number
  rideMin: number
}

/** Chỗ có mái che đi sáng hay chiều đều được thì ghé luôn giữa trưa, khỏi đợi tới đầu giờ chiều. */
function midday(p: Place, at: number, from: number): number {
  const anytime = p.indoor !== false && p.best.includes('sang') && p.best.includes('chieu')
  return anytime && isOpenAt(p, from, p.dur) ? from : at
}

/** Giờ muốn có mặt ở một chỗ, trong khung [from, to]. */
function targetTime(p: Place, meal: number | null, { from, to }: Leg): number {
  const day = startOfDay(from)
  // Tới trước giờ mở thì hẹn lại đúng giờ mở.
  const opens = Math.max(from, atHour(day, hoursFor(p).open[0]))
  if (p.cat === 'food') return meal ?? opens
  if (isHike(p)) return opens
  // Dựng lều lúc chiều, không phải lúc bình minh.
  const slots: Slot[] = isCamping(p) ? ['chieu'] : p.best.length > 0 ? p.best : ['sang', 'chieu']
  for (const slot of SLOT_SEQ) {
    if (!slots.includes(slot)) continue
    const at = atHour(day, SLOT_HOUR[slot])
    if (at + HOUR > to || at + 2.5 * HOUR < from) continue
    const when = midday(p, Math.max(at, from), from)
    if (isOpenAt(p, when, p.dur)) return when
  }
  return opens
}

/** Chia bữa cho các quán: bữa nào còn kịp và chưa có quán thì nhận. */
function assignMeals(foods: Place[], { from, to }: Leg): Map<string, number> {
  const day = startOfDay(from)
  const meals = [atHour(day, LUNCH), atHour(day, DINNER)].filter((t) => t >= from - HOUR && t + HOUR <= to)
  const out = new Map<string, number>()
  for (const p of foods) {
    const i = meals.findIndex((t) => isOpenAt(p, Math.max(t, from), p.dur))
    const [meal] = i >= 0 ? meals.splice(i, 1) : []
    if (meal !== undefined) out.set(p.id, Math.max(meal, from))
  }
  return out
}

/** Xếp các chỗ vào một khung giờ, mỗi chỗ vào buổi đẹp nhất còn kịp. Chỗ không kịp hoặc đóng cửa thì bỏ. */
export function schedule(items: Place[], leg: Leg): Schedule {
  const meals = assignMeals(
    items.filter((p) => p.cat === 'food'),
    leg,
  )
  const waiting = items.map((p) => ({ p, at: targetTime(p, meals.get(p.id) ?? null, leg) }))
  const out: Schedule = { stops: [], places: [], end: leg.from, km: 0, rideMin: 0 }
  let cur = leg.origin

  while (waiting.length > 0) {
    // Tới giờ nào thì đi chỗ hẹn giờ đó; hẹn sát nhau thì đi chỗ gần trước cho đỡ chạy lòng vòng.
    const soonest = Math.min(...waiting.map((w) => Math.max(w.at, out.end)))
    waiting.sort((a, b) => {
      // Leo núi đi trước nhất: tránh nắng trưa và còn đủ giờ xuống.
      const hike = Number(isHike(b.p)) - Number(isHike(a.p))
      if (hike !== 0 && a.p.cat !== 'food' && b.p.cat !== 'food') return hike
      // Đã tới bữa thì ăn trước, đừng để chỗ chơi gần hơn chen vào rồi mất bữa.
      const due = (w: { p: Place; at: number }) => Number(meals.has(w.p.id) && w.at <= out.end)
      if (due(a) !== due(b) && !isHike(a.p) && !isHike(b.p)) return due(b) - due(a)
      const lateA = Math.max(a.at, out.end) > soonest + HOUR / 2 ? 1 : 0
      const lateB = Math.max(b.at, out.end) > soonest + HOUR / 2 ? 1 : 0
      return lateA - lateB || (lateA ? a.at - b.at : roadKm(cur, a.p) - roadKm(cur, b.p))
    })
    const next = waiting.shift()
    if (!next) break
    const { p, at } = next
    const km = roadKm(cur, p)
    const min = rideMinutes(km)
    const arrive = Math.max(out.end + min * 60_000, at)
    if (leg.harsh?.(p, arrive)) {
      // Dời tới lúc nắng dịu; leo núi thì chiều mới đi là trễ, nên bỏ.
      const cool = atHour(startOfDay(leg.from), COOL_HOUR)
      if (arrive < cool && !isHike(p)) waiting.push({ p, at: cool })
      continue
    }
    const room = (leg.to - arrive) / HOUR
    const wanted = isHike(p) ? p.dur : Math.min(p.dur, leg.stayCap)
    if (room < (isHike(p) ? minStay(p, wanted) : Math.min(wanted, 1)) || !isOpenAt(p, arrive, wanted)) continue
    const stay = Math.min(clipStay(p, arrive, wanted), room)
    out.stops.push({ placeId: p.id, arrive, stay, ...(leg.day ? { day: leg.day } : {}) })
    out.places.push(p)
    out.km += km
    out.rideMin += min
    out.end = arrive + stay * HOUR
    cur = p
  }
  return out
}

/** Xếp hạng các chỗ trong một vùng, chấm ở buổi đẹp nhất của chính nó vì lịch trình sẽ đặt nó vào buổi đó. */
export function rankPlaces(list: Place[], at: number, ask: Ask, P: Prep, twoDays = false): { p: Place; s: Scored }[] {
  const out: { p: Place; s: Scored }[] = []
  const day = startOfDay(at)
  for (const p of list) {
    const slot = p.best[0]
    const when = slot ? Math.max(atHour(day, Math.max(SLOT_HOUR[slot], 6)), at) : at
    const dawn = atHour(day + DAY, Math.max(slot ? SLOT_HOUR[slot] : 8, 6))
    const s =
      scorePlace(p, when, Math.min(p.dur, 2), ask, P) ??
      scorePlace(p, atHour(day, 10), 1, ask, P) ??
      // Chợ nổi, chợ sớm: hôm đầu tới nơi thì tan rồi, nhưng sáng hôm sau đi được.
      (twoDays ? scorePlace(p, dawn, 1, ask, P) : null) ??
      (P.must.has(p.id) ? { score: 0, reasons: [], weather: null } : null)
    // Điểm âm là chỗ đã đi rồi hoặc không ưng.
    if (s && (s.score > 0 || P.must.has(p.id))) out.push({ p, s })
  }
  const first = (x: { p: Place }) => (P.must.has(x.p.id) ? 1 : 0)
  return out.sort((a, b) => first(b) - first(a) || b.s.score - a.s.score)
}

const NONE: ReadonlySet<string> = new Set()

/**
 * Xếp danh sách chính, rồi thử thêm từng chỗ dự bị: chỉ nhận khi nó lấp được giờ trống
 * mà không làm rớt hay dời chỗ nào đã xếp quá nửa tiếng.
 */
export function scheduleWithSpares(
  items: Place[],
  spares: Place[],
  leg: Leg,
  max: number,
  must: ReadonlySet<string> = NONE,
): Schedule {
  let best = schedule(items, leg)
  for (const p of spares) {
    if (best.stops.length >= max) break
    const next = schedule([...best.places, p], leg)
    if (next.stops.length <= best.stops.length) continue
    const was = new Map(best.stops.map((x) => [x.placeId, x.arrive]))
    const shifted = next.stops.some((x) => Math.abs(x.arrive - (was.get(x.placeId) ?? x.arrive)) > HOUR / 2)
    if (!shifted) best = next
  }
  // Chỗ người dùng đã chọn mà bị chỗ khác chen mất thì xếp nó trước, rồi mới lấp những chỗ kia vào.
  const need = items.filter((p) => must.has(p.id))
  if (need.length < items.length && need.some((p) => !best.places.includes(p))) {
    return scheduleWithSpares(need, [...items.filter((p) => !must.has(p.id)), ...spares], leg, max, must)
  }
  const last = best.places.at(-1)
  // Đi qua đêm thì đã có chỗ nghỉ, đợi tới tối không sao.
  if (
    !leg.day &&
    last?.cat === 'food' &&
    !must.has(last.id) &&
    best.stops.length > 1 &&
    waitBeforeLast(best) > MAX_WAIT_H * HOUR
  ) {
    const drop = (p: Place) => p.id !== last.id
    return scheduleWithSpares(items.filter(drop), spares.filter(drop), leg, max, must)
  }
  return best
}

/** Thời gian ngồi không trước chặng cuối, đã trừ lúc chạy xe. */
function waitBeforeLast({ stops, places }: Schedule): number {
  const [a, b] = stops.slice(-2)
  const [from, to] = places.slice(-2)
  if (!a || !b || !from || !to) return 0
  return b.arrive - a.arrive - a.stay * HOUR - rideMinutes(roadKm(from, to)) * 60_000
}
