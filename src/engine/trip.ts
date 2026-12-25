import { HCM_CENTER, haversine } from '../lib/geo'
import { isCamping } from '../lib/hours'
import { fold } from '../lib/query'
import { atHour, HOUR } from '../lib/time'
import { briefAt } from '../lib/weather'
import type { Ask, Destination, Home, Keo, Place, WeatherBrief } from '../types'
import type { Prep } from './context'
import { harshIn, rankPlaces, scheduleWithSpares } from './schedule'
import { countUnpriced, EVENT_W, overBudget, RAINY, type Reason, type Scored, sumCost, topReasons } from './score'

export interface Ride {
  km: number
  hours: number
}

const HOME_BY = 21
const MIN_PLAY_H = 3

/** Quãng đường và giờ chạy tính lại theo nơi ở (dữ liệu gốc tính từ Quận 1). */
export function rideFrom(home: Home, d: Destination): Ride {
  // Tàu, xe khách, máy bay thì ở quận nào cũng gần như nhau.
  if (d.access !== 'moto') return { km: d.km, hours: d.rideH }
  const base = haversine(HCM_CENTER, d)
  const ratio = base > 5 ? Math.min(1.6, Math.max(0.5, haversine(home, d) / base)) : 1
  return { km: d.km * ratio, hours: Math.max(0.4, d.rideH * ratio) }
}

/** Người dùng có gõ đúng tên vùng này không, ví dụ "đi Phú Quốc". */
export function isNamed(d: Destination, P: Prep): boolean {
  if (!P.text) return false
  return fold(d.name)
    .split(/\s*[-–,]\s*/)
    .some((part) => part.length >= 4 && P.text.includes(part.replace(/^(dao|quan dao|vuon quoc gia) /, '')))
}

/** Phần điểm chung cho cả vùng: mùa, câu gõ, đã đi, đã lưu. */
export function destScore(d: Destination, at: number, P: Prep, reasons: Reason[]): number {
  let s = P.rng() * 14 - 7
  if (d.months) {
    if (d.months.includes(new Date(at).getMonth() + 1)) {
      s += 10
      reasons.push({ w: 8, text: 'Đang đúng mùa đẹp' })
    } else s -= 16
  }
  const hay = fold(`${d.name} ${d.desc}`)
  const hits = P.q.tokens.filter((t) => hay.includes(t)).length
  const named = isNamed(d, P)
  if (hits > 0 || named) s += named ? 60 : Math.min(45, hits * 30)
  // Chỉ dính một chữ trong câu thì chưa gọi là khớp.
  if (named || (hits > 0 && hits === P.q.tokens.length)) reasons.push({ w: 12, text: 'Khớp với điều bạn gõ' })
  const list = P.byDest.get(d.id) ?? []
  const visited = list.filter((p) => P.visited.has(p.id)).length
  s -= (visited / (list.length || 1)) * 30
  if (visited === 0 && P.visited.size > 0) reasons.push({ w: 2, text: 'Vùng này bạn chưa đi lần nào' })
  if (list.some((p) => P.wish.has(p.id))) {
    s += 15
    reasons.push({ w: 11, text: 'Có chỗ bạn đã lưu muốn đi' })
  }
  return s
}

export function tripWeather(w: WeatherBrief | null, reasons: Reason[]): number {
  if (!w) return 0
  if (w.rainP >= 70) return -28
  if (w.rainP >= RAINY) return -16
  // Không mưa nhưng nóng 35 độ thì cũng đừng khen trời đẹp.
  if (w.rainP >= 20 || w.tempMax >= 35) return 0
  reasons.push({ w: 9, text: `Trời đẹp, mưa chỉ ${w.rainP}%` })
  return 7
}

/** Lý do của một chỗ mà đem nói cho cả vùng thì sai: trời, giờ đẹp, mái che. */
const LOCAL = /^(Trời|Đẹp nhất|Dễ mưa)/

/** Lý do đáng kể của những chỗ nổi bật trong lịch trình. Sự kiện thì nói rõ tên. */
export function highlights(top: { p: Place; s: Scored }[]): Reason[] {
  if (top.length === 0) return []
  const names = top.map(({ p }) => p.name).slice(0, 2)
  const out = top
    .slice(0, 2)
    .flatMap(({ p, s }) => s.reasons.map((r) => (r.w === EVENT_W ? { ...r, text: `${p.name}. ${r.text}` } : r)))
    .filter((r) => r.w >= 8 && !LOCAL.test(r.text))
  return [...out, { w: 5, text: `Có ${names.join(' và ')}` }]
}

/** Đi về trong ngày. Null nếu tới nơi không còn đủ thời gian chơi. */
export function buildTrip(d: Destination, ask: Ask, P: Prep): Keo | null {
  const list = P.byDest.get(d.id) ?? []
  const ride = rideFrom(P.ctx.home, d)
  const arrive = ask.start + ride.hours * HOUR
  const leaveBy = atHour(ask.start, HOME_BY) - ride.hours * HOUR
  if (leaveBy - arrive < MIN_PLAY_H * HOUR) return null

  const ranked = rankPlaces(list, arrive, ask, P)
  const foods = ranked.filter((r) => r.p.cat === 'food').slice(0, 1)
  const pool = ranked.filter((r) => r.p.cat !== 'food' && !isCamping(r.p))
  const forced = P.must.size > 0
  if (pool.length === 0 && !forced) return null
  const sch = scheduleWithSpares(
    [...pool.slice(0, 3), ...foods].map((r) => r.p),
    pool.slice(3, 9).map((r) => r.p),
    { from: arrive, to: leaveBy, origin: d, stayCap: 2.5, harsh: harshIn(P) },
    5,
    P.must,
  )
  // Chỉ chấm và nêu lý do theo những chỗ thật sự có trong lịch.
  const others = pool.filter((r) => sch.places.includes(r.p)).slice(0, 3)
  if (sch.stops.length === 0 || (others.length === 0 && !forced)) return null

  const reasons: Reason[] = highlights(others)
  const weather = briefAt(P.ctx.weather, d, arrive, sch.end)
  const mean = others.reduce((a, r) => a + r.s.score, 0) / (others.length || 1)
  let score = mean + destScore(d, arrive, P, reasons) + tripWeather(weather, reasons)
  if (ride.hours > 1.5) score -= (ride.hours - 1.5) * 5
  if (sch.stops.length < 2) score -= 12
  const cost = sumCost(sch.places)
  score += overBudget(cost, ask.budget ?? P.q.budget)

  return {
    id: `t:${d.id}`,
    kind: 'trip',
    destId: d.id,
    title: d.name,
    subtitle: `Đi về trong ngày, cách khoảng ${Math.round(ride.km)} km`,
    stops: sch.stops,
    start: ask.start,
    end: sch.end + ride.hours * HOUR,
    km: ride.km * 2 + sch.km,
    rideMin: Math.round(ride.hours * 120) + sch.rideMin,
    cost,
    unpriced: countUnpriced(sch.places),
    weather,
    reasons: topReasons(reasons),
    score,
  }
}
