import { haversine, rideMinutes, roadKm } from '../lib/geo'
import { clipStay, isHike, isOpenAt, minStay } from '../lib/hours'
import { HOUR, hourOf } from '../lib/time'
import { briefAt } from '../lib/weather'
import type { Ask, Cat, Keo, LatLng, Place, Stop } from '../types'
import type { Prep } from './context'
import { countUnpriced, isHarsh, isLonelyDark, overBudget, type Scored, scorePlace, sumCost, topReasons } from './score'

export type CitySpan = 'short' | 'half' | 'day'

interface Limit {
  /** Tổng thời gian cả đi lẫn về. */
  hours: number
  stops: number
  /** Ở lại mỗi chỗ tối đa. */
  stay: number
  /** Cách nhà tối đa, theo đường chim bay. */
  radius: number
  distWeight: number
  /** Chỗ ghép cách chỗ trước tối đa. */
  near: number
  /** Chơi ít hơn chừng này tiếng thì chưa đáng gọi là đi nửa ngày, cả ngày. */
  play: number
}

const LIMITS: Record<CitySpan, Limit> = {
  short: { hours: 4, stops: 2, stay: 1.75, radius: 10, distWeight: 1.3, near: 2.8, play: 0 },
  half: { hours: 6.5, stops: 3, stay: 2.25, radius: 22, distWeight: 0.6, near: 5, play: 3 },
  day: { hours: 10, stops: 4, stay: 2.5, radius: 22, distWeight: 0.6, near: 5, play: 5 },
}

const COMPANION_MIN_SCORE = 32
const MEAL_STAY_H = 1.25
/** Điểm trừ cho mỗi tiếng chơi còn thiếu. */
const THIN_PENALTY = 14
const MIN_POOL = 15

interface Companion {
  place: Place
  km: number
  score: number
}

function isMealTime(h: number): boolean {
  return (h >= 11 && h < 13.5) || (h >= 17.75 && h < 20.5)
}

/** Chỗ ghép gần đó. want: chỉ lấy các loại này; null thì lấy loại chưa có trong kèo. */
function pickCompanion(
  from: LatLng,
  leave: number,
  used: Place[],
  want: Cat[] | null,
  ask: Ask,
  P: Prep,
  stayCap: number,
  radius: number,
): Companion | null {
  const usedIds = new Set(used.map((u) => u.id))
  const usedCats = new Set(used.map((u) => u.cat))
  let best: (Companion & { total: number }) | null = null
  for (const c of P.city) {
    if (usedIds.has(c.id)) continue
    if (want ? !want.includes(c.cat) : usedCats.has(c.cat)) continue
    if (haversine(from, c) > radius) continue
    const km = roadKm(from, c)
    const arrive = leave + rideMinutes(km) * 60_000
    const scored = scorePlace(c, arrive, Math.min(c.dur, stayCap), ask, P)
    if (!scored || isHarsh(c, arrive, scored.weather) || isLonelyDark(c, arrive)) continue
    const total = scored.score - km * 6
    if (total < COMPANION_MIN_SCORE) continue
    if (!best || total > best.total) best = { place: c, km, score: scored.score, total }
  }
  return best
}

/** Dựng một kèo trong phố quanh một điểm chính. Null nếu không xếp vừa giờ. */
export function buildCity(anchor: Place, anchorScore: Scored, ask: Ask, P: Prep, span: CitySpan): Keo | null {
  const home = P.ctx.home
  const limit = LIMITS[span]
  const latest = ask.start + limit.hours * HOUR
  const chosen: Place[] = []
  const stops: Stop[] = []
  const extra: number[] = []
  let cur: LatLng = home
  let t = ask.start
  let km = 0
  let rideMin = 0
  const budget = ask.budget ?? P.q.budget
  /** Chỗ ghép thêm chỉ được tiêu phần tiền còn lại. */
  const rest = (): Ask => {
    if (budget === null) return ask
    const spent = sumCost(chosen)
    return { ...ask, budget: Math.max(0, budget - (spent ? (spent[0] + spent[1]) / 2 : 0)) }
  }

  /** Thêm chặng nếu đi xong vẫn kịp về nhà đúng hạn. */
  const add = (p: Place, legKm: number, wanted: number): boolean => {
    const min = rideMinutes(legKm)
    const arrive = t + min * 60_000
    if (!isOpenAt(p, arrive, wanted)) return false
    const backMs = rideMinutes(roadKm(p, home)) * 60_000
    const room = (latest - backMs - arrive) / HOUR
    const stay = Math.min(clipStay(p, arrive, wanted), Math.floor(room * 4) / 4)
    if (stay < (isHike(p) ? minStay(p, wanted) : Math.min(0.75, wanted))) return false
    stops.push({ placeId: p.id, arrive, stay })
    chosen.push(p)
    t = arrive + stay * HOUR
    km += legKm
    rideMin += min
    cur = p
    return true
  }

  // Xuất phát đúng giờ cơm mà điểm chính không phải quán ăn: ăn trước rồi mới chơi.
  const h0 = hourOf(ask.start)
  const mealFirst = anchor.cat !== 'food' && ((h0 >= 11 && h0 < 12.75) || (h0 >= 18 && h0 < 19.5))
  if (mealFirst) {
    const leave = ask.start + rideMinutes(roadKm(home, anchor)) * 60_000
    const food = pickCompanion(anchor, leave, [anchor], ['food'], ask, P, MEAL_STAY_H, limit.near)
    if (food && add(food.place, roadKm(home, food.place), Math.min(food.place.dur, MEAL_STAY_H))) extra.push(food.score)
  }

  if (!add(anchor, roadKm(cur, anchor), Math.min(anchor.dur, limit.stay + 0.5))) return null

  while (stops.length < limit.stops) {
    const hasFood = chosen.some((c) => c.cat === 'food')
    const hasDrink = chosen.some((c) => c.cat === 'cafe')
    let want: Cat[] | null = null
    if (isMealTime(hourOf(t)) && !hasFood) want = ['food']
    else if (!hasFood && !hasDrink) want = ['cafe', 'food']
    const c =
      pickCompanion(cur, t, chosen, want, rest(), P, limit.stay, limit.near) ??
      (want ? pickCompanion(cur, t, chosen, null, rest(), P, limit.stay, limit.near) : null)
    if (!c || !add(c.place, c.km, Math.min(c.place.dur, limit.stay))) break
    extra.push(c.score)
  }

  const backKm = roadKm(cur, home)
  const backMin = rideMinutes(backKm)
  const end = t + backMin * 60_000
  const cost = sumCost(chosen)
  const extraMean = extra.reduce((a, b) => a + b, 0) / (extra.length || 1)
  let score = anchorScore.score + (extra.length > 0 ? (extraMean - 50) * 0.3 : -6)
  score += overBudget(cost, budget)
  const played = stops.reduce((h, s) => h + s.stay, 0)
  score -= Math.max(0, limit.play - played) * THIN_PENALTY

  return {
    id: `c:${anchor.id}`,
    kind: 'city',
    destId: null,
    title: anchor.name,
    subtitle: [...new Set(chosen.map((c) => c.area))].slice(0, 2).join(' · '),
    stops,
    start: ask.start,
    end,
    km: km + backKm,
    rideMin: rideMin + backMin,
    cost,
    unpriced: countUnpriced(chosen),
    weather: briefAt(P.ctx.weather, anchor, ask.start, end),
    reasons: topReasons(anchorScore.reasons),
    score,
  }
}

/** Các kèo trong phố tốt nhất, chưa lọc trùng kiểu. */
export function cityCandidates(ask: Ask, P: Prep, span: CitySpan, limit: number): Keo[] {
  const home = P.ctx.home
  const { radius, distWeight, stay } = LIMITS[span]
  const within = (r: number) => P.city.filter((p) => haversine(home, p) <= r)
  let pool = within(radius)
  if (pool.length < MIN_POOL) pool = within(radius * 1.8)
  // Nhà ở xa trung tâm (Củ Chi, Cần Giờ...) thì lấy những chỗ gần nhất thay vì trả về rỗng.
  if (pool.length < MIN_POOL) {
    pool = [...P.city].sort((a, b) => haversine(home, a) - haversine(home, b)).slice(0, MIN_POOL * 2)
  }

  const scored: { p: Place; s: Scored }[] = []
  for (const p of pool) {
    const km = roadKm(home, p)
    const arrive = ask.start + rideMinutes(km) * 60_000
    const s = scorePlace(p, arrive, Math.min(p.dur, stay + 0.5), ask, P, { km, weight: distWeight })
    // Loại hẳn chứ không chỉ trừ điểm: lúc cần 3 kèo khác nhau thì điểm thấp vẫn có thể được chọn.
    if (s && !isLonelyDark(p, arrive)) scored.push({ p, s })
  }
  scored.sort((a, b) => b.s.score - a.s.score)

  const out: Keo[] = []
  for (const { p, s } of scored) {
    if (out.length >= limit) break
    const k = buildCity(p, s, ask, P, span)
    if (k) out.push(k)
  }
  return out
}
