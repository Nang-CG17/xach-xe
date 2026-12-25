import { isCamping } from '../lib/hours'
import { atHour, DAY, HOUR, startOfDay } from '../lib/time'
import { briefAt } from '../lib/weather'
import type { Ask, Destination, Keo, Place } from '../types'
import type { Prep } from './context'
import { harshIn, rankPlaces, scheduleWithSpares } from './schedule'
import { countUnpriced, overBudget, type Reason, sumCost, topReasons } from './score'
import { destScore, highlights, rideFrom, tripWeather } from './trip'

/** Chạy xa hơn mức này thì hai ngày là quá gấp. */
export const LONG_RIDE_H = 6.5
const MAX_RIDE_H = 10

/** Chia chỗ chơi vào hai ngày: bình minh để ngày 2, hoàng hôn và tối để ngày 1, còn lại bù cho ngày rảnh hơn. */
function splitDays(places: Place[], hours1: number, hours2: number): [Place[], Place[]] {
  const days: [Place[], Place[]] = [[], []]
  const load = [0, 0]
  for (const p of places) {
    const early = p.best.includes('sang-som')
    const late = p.best.includes('hoang-hon') || p.best.includes('toi')
    if (isCamping(p)) {
      days[0].push(p)
      load[0] += 3
      continue
    }
    const day = early !== late ? (early ? 1 : 0) : load[0] / hours1 > load[1] / hours2 ? 1 : 0
    days[day].push(p)
    load[day] += Math.min(p.dur, 3)
  }
  return days
}

/** Đi hai ngày một đêm. */
export function buildOvernight(d: Destination, ask: Ask, P: Prep): Keo | null {
  const list = P.byDest.get(d.id) ?? []
  const ride = rideFrom(P.ctx.home, d)
  if (ride.hours > MAX_RIDE_H) return null
  const arrive = ask.start + ride.hours * HOUR
  const day1End = atHour(ask.start, 21.5)
  const day2 = startOfDay(ask.start) + DAY
  const day2Start = atHour(day2, 5.25)
  // Về tới nhà trước 20 giờ; đường càng xa càng phải rời sớm, nhưng vẫn chừa buổi sáng.
  const day2End = Math.max(atHour(day2, 10.5), atHour(day2, 20) - ride.hours * HOUR)

  const ranked = rankPlaces(list, arrive, ask, P, true)
  const foods = ranked.filter((r) => r.p.cat === 'food').slice(0, 2)
  const others = ranked.filter((r) => r.p.cat !== 'food').slice(0, 5)
  const need = ranked.filter((r) => P.must.has(r.p.id)).map((r) => r.p)
  if (others.length < 2 && need.length === 0) return null

  const [d1, d2] = splitDays(
    others.map((r) => r.p),
    Math.max(1, (day1End - arrive) / HOUR - 1.5),
    Math.max(1, (day2End - day2Start) / HOUR - 1),
  )
  if (foods[0]) d1.push(foods[0].p)
  if (foods[1]) d2.push(foods[1].p)

  const leg = { stayCap: 3, harsh: harshIn(P) }
  const spares = ranked.filter((r) => r.p.cat !== 'food' && !others.includes(r)).map((r) => r.p)
  const plan = (first: Place[], second: Place[]) => {
    const s1 = scheduleWithSpares(first, spares, { ...leg, from: arrive, to: day1End, origin: d, day: 1 }, 4, P.must)
    const left = (p: Place) => !s1.places.includes(p)
    const s2 = scheduleWithSpares(
      second.filter(left),
      [...first.filter((p) => p.cat !== 'food'), ...spares].filter(left),
      { ...leg, from: day2Start, to: day2End, origin: s1.places.at(-1) ?? d, day: 2 },
      4,
      P.must,
    )
    return { s1, s2, ok: need.every((p) => s1.places.includes(p) || s2.places.includes(p)) }
  }
  let best = plan(d1, d2)
  // Chỗ người dùng đã chọn rơi vào ngày không hợp giờ thì thử ngày kia.
  const without = (list: Place[]) => list.filter((p) => !need.includes(p))
  if (!best.ok) best = plan(without(d1), [...need, ...without(d2)])
  if (!best.ok) best = plan([...need, ...without(d1)], without(d2))
  const { s1, s2 } = best
  const stops = [...s1.stops, ...s2.stops]
  if (stops.length < (need.length > 0 ? 1 : 2)) return null

  const reasons: Reason[] = highlights(others.filter((r) => s1.places.includes(r.p) || s2.places.includes(r.p)))
  const leave = s2.stops.length > 0 ? s2.end : day2End
  const weather = briefAt(P.ctx.weather, d, arrive, leave)
  const top = others.slice(0, 4)
  const mean = top.reduce((a, r) => a + r.s.score, 0) / (top.length || 1)
  let score = mean + destScore(d, arrive, P, reasons) + tripWeather(weather, reasons)
  if (d.region === 'near') score -= 6
  const cost = sumCost([...s1.places, ...s2.places])
  score += overBudget(cost, ask.budget ?? P.q.budget)
  if (ride.hours > 5) score -= (ride.hours - 5) * 5
  if (ride.hours > LONG_RIDE_H) {
    score -= 10
    reasons.push({ w: 14, text: 'Đường xa, nên đi 3 ngày cho đỡ mệt' })
  }

  return {
    id: `o:${d.id}`,
    kind: 'overnight',
    destId: d.id,
    title: d.name,
    subtitle: `2 ngày 1 đêm, cách khoảng ${Math.round(ride.km)} km`,
    stops,
    start: ask.start,
    end: leave + ride.hours * HOUR,
    km: ride.km * 2 + s1.km + s2.km,
    rideMin: Math.round(ride.hours * 120) + s1.rideMin + s2.rideMin,
    cost,
    unpriced: countUnpriced([...s1.places, ...s2.places]),
    weather,
    reasons: topReasons(reasons),
    score,
  }
}
