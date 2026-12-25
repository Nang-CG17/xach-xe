import type { Ask, Cat, Destination, Home, Keo, LatLng, Place, Slot, Stop, Vibe, Visit, WeatherBrief } from '../types'
import { HCM_CENTER, hashString, haversine, mulberry32, rideMinutes, roadKm } from './geo'
import { fold, parseQuery, type QueryHints, queryScore } from './query'
import { atHour, DAY, fmtKm, HOUR, hourOf, isOpenDuring, SLOT_LABEL, slotDistance, slotOf, startOfDay } from './time'
import { briefAt, type WeatherData } from './weather'

export interface Ctx {
  places: Place[]
  dests: Destination[]
  home: Home
  weather: WeatherData | null
  visits: Visit[]
  wishlist: string[]
  hidden: string[]
  /** Các kèo đã hiện ra trong phiên này (để đổi kèo ra cái mới). */
  seen: string[]
  now: number
}

interface Prep {
  ctx: Ctx
  byId: Map<string, Place>
  byDest: Map<string, Place[]>
  city: Place[]
  visited: Map<string, { n: number; lastAt: number; lastRating: number }>
  wish: Set<string>
  hidden: Set<string>
  seen: Set<string>
  q: QueryHints
  rng: () => number
}

interface Reason {
  w: number
  text: string
}

interface Scored {
  score: number
  reasons: Reason[]
  weather: WeatherBrief | null
}

const MOOD_CAT: Partial<Record<Vibe, Cat[]>> = {
  'an-uong': ['food', 'cafe'],
  'van-dong': ['activity'],
  'mao-hiem': ['activity'],
  'thien-nhien': ['nature'],
  'van-hoa': ['culture'],
  'nao-nhiet': ['fun'],
  chill: ['cafe'],
}

export const VIBE_LABEL: Record<Vibe, string> = {
  chill: 'chill',
  'lang-man': 'lãng mạn',
  'van-dong': 'vận động',
  'kham-pha': 'khám phá',
  'an-uong': 'ăn uống',
  'song-ao': 'sống ảo',
  'yen-tinh': 'yên tĩnh',
  'nao-nhiet': 'náo nhiệt',
  'thien-nhien': 'thiên nhiên',
  'van-hoa': 'văn hóa',
  'mao-hiem': 'mạo hiểm',
  'ngam-canh': 'ngắm cảnh',
}

function prepare(ctx: Ctx, ask: Ask, salt: number): Prep {
  const byId = new Map<string, Place>()
  const byDest = new Map<string, Place[]>()
  const city: Place[] = []
  const hidden = new Set(ctx.hidden)
  for (const p of ctx.places) {
    byId.set(p.id, p)
    if (hidden.has(p.id)) continue
    if (p.dest) {
      const list = byDest.get(p.dest)
      if (list) list.push(p)
      else byDest.set(p.dest, [p])
    } else {
      city.push(p)
    }
  }
  const visited = new Map<string, { n: number; lastAt: number; lastRating: number }>()
  for (const v of ctx.visits) {
    const cur = visited.get(v.placeId)
    if (!cur) visited.set(v.placeId, { n: 1, lastAt: v.at, lastRating: v.rating })
    else {
      cur.n++
      if (v.at > cur.lastAt) {
        cur.lastAt = v.at
        cur.lastRating = v.rating
      }
    }
  }
  const seedStr = `${ask.span}|${Math.floor(ask.start / HOUR)}|${ask.who}|${ask.moods.join(',')}|${ask.text}|${salt}`
  return {
    ctx,
    byId,
    byDest,
    city,
    visited,
    wish: new Set(ctx.wishlist),
    hidden,
    seen: new Set(ctx.seen),
    q: parseQuery(ask.text),
    rng: mulberry32(hashString(seedStr)),
  }
}

/** Chấm điểm một địa điểm cho một thời điểm tới nơi cụ thể. Null nếu không đi được (đóng cửa). */
function scorePlace(
  p: Place,
  arrive: number,
  stay: number,
  ask: Ask,
  P: Prep,
  distKm: number | null,
  distWeight: number,
): Scored | null {
  if (!isOpenDuring(p.open, arrive, stay)) return null

  const reasons: Reason[] = []
  let s = 50

  // Thời điểm trong ngày.
  const slot = slotOf(arrive)
  if (p.best.length) {
    const d = Math.min(...p.best.map((b) => slotDistance(b, slot)))
    if (d === 0) {
      s += 14
      reasons.push({ w: 9, text: `Đẹp nhất ${SLOT_LABEL[slot]}` })
    } else if (d === 1) s += 4
    else s -= 6 + d * 2
  }

  // Thời tiết.
  const w = briefAt(P.ctx.weather, p, arrive, arrive + stay * HOUR)
  if (w) {
    const h = hourOf(arrive)
    const midday = h >= 10 && h < 15.5
    const outdoorFactor = p.indoor === false ? 1 : p.indoor === 'mixed' ? 0.5 : 0
    if (outdoorFactor > 0) {
      if (w.rainP >= 70) s -= 45 * outdoorFactor
      else if (w.rainP >= 50) s -= 28 * outdoorFactor
      else if (w.rainP >= 30) s -= 10 * outdoorFactor
      else if (w.rainP < 15) {
        s += 6 * outdoorFactor
        if (outdoorFactor === 1) reasons.push({ w: 7, text: `Trời khô ráo (mưa ${w.rainP}%)` })
      }
      if (midday && w.tempMax >= 35) s -= 14 * outdoorFactor
      else if (midday && w.tempMax >= 33) s -= 6 * outdoorFactor
    } else {
      if (w.rainP >= 50) {
        s += 14
        reasons.push({ w: 10, text: `Dễ mưa (${w.rainP}%) nhưng chỗ này có mái che` })
      } else if (midday && w.tempMax >= 34) {
        s += 8
        reasons.push({ w: 6, text: `Trốn nắng ${w.tempMax}° trong nhà` })
      }
    }
  }

  // Tâm trạng.
  if (ask.moods.length) {
    const hit: Vibe[] = []
    for (const m of ask.moods) {
      if (p.vibes.includes(m) || MOOD_CAT[m]?.includes(p.cat)) hit.push(m)
    }
    if (hit.length) {
      s += Math.min(34, hit.length * 16)
      reasons.push({ w: 8, text: `Hợp tâm trạng: ${hit.map((v) => VIBE_LABEL[v]).join(', ')}` })
    } else s -= 14
  }

  // Đi với ai.
  if (p.who.length) s += p.who.includes(ask.who) ? 8 : -12

  // Ngân sách.
  const budget = ask.budget ?? P.q.budget
  if (budget !== null && p.cost) {
    if (p.cost[0] > budget) s -= 30
    else if (p.cost[1] <= budget) s += 4
  }

  // Mới hay cũ.
  const v = P.visited.get(p.id)
  if (v) {
    const days = (P.ctx.now - v.lastAt) / DAY
    if (v.lastRating >= 4 && days > 45) {
      s -= 8
      reasons.push({ w: 3, text: 'Chỗ quen bạn từng chấm điểm cao' })
    } else s -= 40
  } else if (!p.custom) {
    reasons.push({ w: 2, text: 'Bạn chưa tới lần nào' })
  }
  if (P.wish.has(p.id)) {
    s += 22
    reasons.push({ w: 11, text: 'Bạn đã lưu muốn đi' })
  }

  // Mùa.
  if (p.months) {
    const m = new Date(arrive).getMonth() + 1
    if (p.months.includes(m)) {
      s += 10
      reasons.push({ w: 7, text: 'Đang đúng mùa đẹp' })
    } else s -= 18
  }

  // Khoảng cách từ nhà.
  if (distKm !== null) {
    s -= Math.max(0, distKm - 4) * distWeight
    if (distKm <= 5) reasons.push({ w: 4, text: `Gần nhà, chỉ ${fmtKm(distKm)}` })
  }

  // Câu người dùng gõ.
  const qs = queryScore(p, P.q)
  s += qs
  if (qs >= 20) reasons.push({ w: 12, text: 'Khớp với điều bạn gõ' })

  s += P.rng() * 14 - 7
  return { score: s, reasons, weather: w }
}

function topReasons(reasons: Reason[], n = 3): string[] {
  const sorted = [...reasons].sort((a, b) => b.w - a.w).map((r) => r.text)
  return [...new Set(sorted)].slice(0, n)
}

function sumCost(places: Place[]): [number, number] | null {
  let lo = 0
  let hi = 0
  let known = 0
  for (const p of places) {
    if (!p.cost) continue
    known++
    lo += p.cost[0]
    hi += p.cost[1]
  }
  return known ? [lo, hi] : null
}

const SPAN_HOURS = { short: 3.5, half: 6, day: 9.5, overnight: 0 } as const
const SPAN_STOPS = { short: 2, half: 3, day: 4, overnight: 0 } as const
const STAY_CAP = { short: 1.75, half: 2.25, day: 2.5, overnight: 3 } as const

function inMealWindow(h: number): boolean {
  return (h >= 11 && h < 13.5) || (h >= 17.75 && h < 20.5)
}

/** Chọn điểm ghép gần đó (ăn uống, cà phê, dạo chơi) cho lịch trình trong phố. */
function pickCompanion(
  near: LatLng,
  arrive: number,
  used: Place[],
  want: Cat[] | null,
  ask: Ask,
  P: Prep,
  stayCap: number,
): { place: Place; scored: Scored; km: number } | null {
  const usedIds = new Set(used.map((u) => u.id))
  const usedCats = new Set(used.map((u) => u.cat))
  let best: { place: Place; scored: Scored; km: number; total: number } | null = null
  for (const c of P.city) {
    if (usedIds.has(c.id)) continue
    if (want ? !want.includes(c.cat) : usedCats.has(c.cat)) continue
    const air = haversine(near, c)
    if (air > 2.8) continue
    const km = air * 1.3
    const stay = Math.min(c.dur, stayCap)
    const sc = scorePlace(c, arrive + rideMinutes(km) * 60_000, stay, ask, P, null, 0)
    if (!sc) continue
    const total = sc.score - km * 6
    if (total < 32) continue
    if (!best || total > best.total) best = { place: c, scored: sc, km, total }
  }
  return best
}

function buildCity(anchor: Place, anchorScore: Scored, ask: Ask, P: Prep, span: 'short' | 'half' | 'day'): Keo | null {
  const home = P.ctx.home
  const maxStops = SPAN_STOPS[span]
  const budgetH = SPAN_HOURS[span]
  const stayCap = STAY_CAP[span]
  const chosen: Place[] = []
  const stops: Stop[] = []
  let cur: LatLng = home
  let t = ask.start
  let km = 0
  let rideMin = 0
  const extra: number[] = []

  const add = (p: Place, legKm: number, stay: number) => {
    const min = rideMinutes(legKm)
    t += min * 60_000
    km += legKm
    rideMin += min
    stops.push({ placeId: p.id, arrive: t, stay })
    chosen.push(p)
    t += stay * HOUR
    cur = p
  }

  // Xuất phát đúng giờ cơm mà điểm chính không phải quán ăn: ăn trước rồi mới chơi.
  const startHour = hourOf(ask.start)
  const mealFirst =
    anchor.cat !== 'food' && ((startHour >= 11 && startHour < 12.75) || (startHour >= 18 && startHour < 19.5))
  if (mealFirst && maxStops >= 2) {
    const f = pickCompanion(
      anchor,
      ask.start + rideMinutes(roadKm(home, anchor)) * 60_000,
      [anchor],
      ['food'],
      ask,
      P,
      1.25,
    )
    if (f) {
      add(f.place, roadKm(home, f.place), Math.min(f.place.dur, 1.25))
      extra.push(f.scored.score)
    }
  }

  const anchorStay = Math.min(anchor.dur, stayCap + 0.5)
  const legToAnchor = roadKm(cur, anchor)
  if (!isOpenDuring(anchor.open, t + rideMinutes(legToAnchor) * 60_000, anchorStay)) return null
  add(anchor, legToAnchor, anchorStay)

  while (stops.length < maxStops) {
    const elapsed = (t - ask.start) / HOUR
    if (elapsed > budgetH - 1) break
    const h = hourOf(t)
    const hasEat = chosen.some((c) => c.cat === 'food' || c.cat === 'cafe')
    const hasFood = chosen.some((c) => c.cat === 'food')
    let want: Cat[] | null = null
    if (inMealWindow(h) && !hasFood) want = ['food']
    else if (!hasEat) want = ['cafe', 'food']
    const c =
      pickCompanion(cur, t, chosen, want, ask, P, stayCap) ??
      (want ? pickCompanion(cur, t, chosen, null, ask, P, stayCap) : null)
    if (!c) break
    const stay = Math.min(c.place.dur, stayCap)
    if (elapsed + rideMinutes(c.km) / 60 + stay > budgetH * 1.15) break
    add(c.place, c.km, stay)
    extra.push(c.scored.score)
  }

  const backKm = roadKm(cur, home)
  const backMin = rideMinutes(backKm)
  km += backKm
  rideMin += backMin
  const end = t + backMin * 60_000

  const score = anchorScore.score + (extra.length ? (extra.reduce((a, b) => a + b, 0) / extra.length - 50) * 0.3 : -4)
  const reasons = topReasons(anchorScore.reasons)
  const areas = [...new Set(chosen.map((c) => c.area))]
  return {
    id: `c:${anchor.id}`,
    kind: 'city',
    destId: null,
    title: anchor.name,
    subtitle: areas.slice(0, 2).join(' · '),
    stops,
    start: ask.start,
    end,
    km,
    rideMin,
    cost: sumCost(chosen),
    weather: briefAt(P.ctx.weather, anchor, ask.start, end),
    reasons,
    score,
  }
}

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

/**
 * Xếp các điểm vào một khung giờ: mỗi điểm được đặt vào buổi đẹp nhất còn kịp,
 * điểm nào không kịp hoặc đóng cửa thì bỏ.
 */
function schedule(
  items: Place[],
  from: number,
  to: number,
  origin: LatLng,
  stayCap: number,
  day: 1 | 2 | undefined,
  lunchFirst: boolean,
): { stops: Stop[]; places: Place[]; end: number; km: number; rideMin: number } {
  const dayStart = startOfDay(from)
  const target = (p: Place): number => {
    if (p.cat === 'food') {
      // Bữa trưa hoặc bữa tối, tuỳ khung giờ còn lại.
      const lunch = atHour(dayStart, 11.75)
      const dinner = atHour(dayStart, 18.25)
      if (lunchFirst && lunch >= from - HOUR && lunch < to) return lunch
      if (dinner >= from && dinner < to) return dinner
      if (lunch >= from - HOUR && lunch < to) return lunch
      return from
    }
    // Buổi đẹp nhất của điểm này mà còn nằm trong khung giờ.
    const slots = p.best.length ? p.best : (['sang', 'chieu'] as Slot[])
    let bestT = -1
    for (const sl of SLOT_SEQ) {
      if (!slots.includes(sl)) continue
      const tt = atHour(dayStart, SLOT_HOUR[sl])
      if (tt + HOUR <= to && tt + 2.5 * HOUR >= from) {
        bestT = Math.max(tt, from)
        break
      }
    }
    return bestT >= 0 ? bestT : from
  }

  const ordered = [...items].map((p) => ({ p, at: target(p) })).sort((a, b) => a.at - b.at)
  const stops: Stop[] = []
  const places: Place[] = []
  let t = from
  let cur = origin
  let km = 0
  let rideMin = 0
  for (const { p, at } of ordered) {
    const legKm = roadKm(cur, p)
    const min = stops.length === 0 ? Math.min(rideMinutes(legKm), 20) : rideMinutes(legKm)
    const arrive = Math.max(t + min * 60_000, at)
    const stay = Math.min(p.dur, stayCap)
    if (arrive + Math.min(stay, 1) * HOUR > to) continue
    if (!isOpenDuring(p.open, arrive, stay)) continue
    const realStay = Math.min(stay, (to - arrive) / HOUR)
    stops.push({ placeId: p.id, arrive, stay: realStay, day })
    places.push(p)
    km += stops.length === 1 ? Math.min(legKm, 8) : legKm
    rideMin += min
    t = arrive + realStay * HOUR
    cur = p
  }
  return { stops, places, end: t, km, rideMin }
}

/** Điều chỉnh quãng đường và thời gian chạy xe theo nơi ở thật (dữ liệu gốc tính từ Quận 1). */
function rideFrom(home: Home, d: Destination): { km: number; hours: number } {
  const base = haversine(HCM_CENTER, d)
  const mine = haversine(home, d)
  const ratio = base > 5 ? Math.min(1.6, Math.max(0.5, mine / base)) : 1
  return { km: d.km * ratio, hours: Math.max(0.4, d.rideH * ratio) }
}

function destBase(d: Destination, ride: { km: number; hours: number }, at: number, P: Prep, reasons: Reason[]): number {
  let s = 0
  if (d.months) {
    const m = new Date(at).getMonth() + 1
    if (d.months.includes(m)) {
      s += 10
      reasons.push({ w: 8, text: 'Đang đúng mùa đẹp' })
    } else s -= 16
  }
  const tokens = P.q.tokens
  if (tokens.length) {
    const hay = fold(`${d.name} ${d.desc}`)
    let hit = 0
    for (const t of tokens) if (hay.includes(t)) hit++
    if (hit) {
      s += Math.min(45, hit * 30)
      reasons.push({ w: 12, text: 'Khớp với điều bạn gõ' })
    }
  }
  const list = P.byDest.get(d.id) ?? []
  if (list.length) {
    const visited = list.filter((p) => P.visited.has(p.id)).length
    s -= (visited / list.length) * 30
    if (visited === 0) reasons.push({ w: 2, text: 'Vùng này bạn chưa đi lần nào' })
    if (list.some((p) => P.wish.has(p.id))) {
      s += 15
      reasons.push({ w: 11, text: 'Có chỗ bạn đã lưu muốn đi' })
    }
  }
  reasons.push({ w: 5, text: `Chạy xe khoảng ${fmtRide(ride.hours)} (${Math.round(ride.km)} km)` })
  s += P.rng() * 14 - 7
  return s
}

function fmtRide(h: number): string {
  const half = Math.round(h * 2) / 2
  if (half < 1) return `${Math.round(h * 60)} phút`
  if (half % 1 === 0) return `${half} tiếng`
  return `${Math.floor(half)} tiếng rưỡi`
}

function weatherAdjust(w: WeatherBrief | null, reasons: Reason[]): number {
  if (!w) return 0
  if (w.rainP >= 70) return -28
  if (w.rainP >= 50) return -16
  if (w.rainP < 20) {
    reasons.push({ w: 9, text: `Trời đẹp, mưa chỉ ${w.rainP}%` })
    return 7
  }
  return 0
}

function rankPlaces(list: Place[], at: number, ask: Ask, P: Prep): { p: Place; sc: Scored }[] {
  const out: { p: Place; sc: Scored }[] = []
  for (const p of list) {
    // Chấm ở buổi đẹp nhất của chính nó, vì lịch trình sẽ xếp nó vào đúng buổi đó.
    const slot = p.best[0]
    const when = slot ? atHour(startOfDay(at), Math.max(SLOT_HOUR[slot], 6)) : at
    const sc =
      scorePlace(p, Math.max(when, at), Math.min(p.dur, 2), ask, P, null, 0) ??
      scorePlace(p, atHour(startOfDay(at), 10), 1, ask, P, null, 0)
    if (sc) out.push({ p, sc })
  }
  return out.sort((a, b) => b.sc.score - a.sc.score)
}

function buildTrip(d: Destination, ask: Ask, P: Prep): Keo | null {
  const list = P.byDest.get(d.id)
  if (!list?.length) return null
  const ride = rideFrom(P.ctx.home, d)
  const arrive = ask.start + ride.hours * HOUR
  const homeBy = atHour(ask.start, 21)
  const leaveBy = homeBy - ride.hours * HOUR
  if ((leaveBy - arrive) / HOUR < 3) return null

  const reasons: Reason[] = []
  const ranked = rankPlaces(list, arrive, ask, P)
  if (!ranked.length) return null
  const foods = ranked.filter((r) => r.p.cat === 'food').slice(0, 1)
  const others = ranked.filter((r) => r.p.cat !== 'food').slice(0, 3)
  if (!others.length) return null
  const picked = [...others, ...foods]
  const sch = schedule(
    picked.map((r) => r.p),
    arrive,
    leaveBy,
    d,
    2.5,
    undefined,
    true,
  )
  if (!sch.stops.length) return null

  const end = sch.end + ride.hours * HOUR
  const w = briefAt(P.ctx.weather, d, arrive, sch.end)
  const mean = others.reduce((a, r) => a + r.sc.score, 0) / others.length
  let score = mean + destBase(d, ride, arrive, P, reasons) + weatherAdjust(w, reasons)
  if (ride.hours > 1.5) score -= (ride.hours - 1.5) * 5
  for (const r of others.slice(0, 2))
    reasons.push(
      ...r.sc.reasons.filter((x) => x.w >= 8 && !x.text.startsWith('Trời') && !x.text.startsWith('Đẹp nhất')),
    )

  return {
    id: `t:${d.id}`,
    kind: 'trip',
    destId: d.id,
    title: d.name,
    subtitle: `Đi về trong ngày · ${Math.round(ride.km)} km`,
    stops: sch.stops,
    start: ask.start,
    end,
    km: ride.km * 2 + sch.km,
    rideMin: Math.round(ride.hours * 120) + sch.rideMin,
    cost: sumCost(sch.places),
    weather: w,
    reasons: topReasons(reasons),
    score,
  }
}

function buildOvernight(d: Destination, ask: Ask, P: Prep): Keo | null {
  const list = P.byDest.get(d.id)
  if (!list?.length) return null
  const ride = rideFrom(P.ctx.home, d)
  if (ride.hours > 10) return null
  const arrive = ask.start + ride.hours * HOUR
  const day1End = atHour(ask.start, 21.5)
  const day2 = startOfDay(ask.start) + DAY
  const day2Start = atHour(day2, 5.25)
  // Về tới nhà trước 20h; đường càng xa càng phải rời sớm.
  const day2End = Math.max(atHour(day2, 10.5), atHour(day2, 20) - ride.hours * HOUR)

  const reasons: Reason[] = []
  const ranked = rankPlaces(list, arrive, ask, P)
  const foods = ranked.filter((r) => r.p.cat === 'food').slice(0, 2)
  const others = ranked.filter((r) => r.p.cat !== 'food').slice(0, 5)
  if (others.length < 2) return null

  const d1: Place[] = []
  const d2: Place[] = []
  let load1 = 0
  let load2 = 0
  const cap1 = Math.max(1, (day1End - arrive) / HOUR - 1.5)
  const cap2 = Math.max(1, (day2End - day2Start) / HOUR - 1)
  for (const { p } of others) {
    const early = p.best.includes('sang-som')
    const late = p.best.includes('hoang-hon') || p.best.includes('toi')
    let toDay2: boolean
    if (early && !late) toDay2 = true
    else if (late && !early) toDay2 = false
    else toDay2 = load1 / cap1 > load2 / cap2
    if (toDay2) {
      d2.push(p)
      load2 += Math.min(p.dur, 3)
    } else {
      d1.push(p)
      load1 += Math.min(p.dur, 3)
    }
  }
  if (foods[0]) d1.push(foods[0].p)
  if (foods[1]) d2.push(foods[1].p)

  const s1 = schedule(d1, arrive, day1End, d, 3, 1, false)
  const s2 = schedule(d2, day2Start, day2End, s1.places[s1.places.length - 1] ?? d, 3, 2, true)
  const stops = [...s1.stops, ...s2.stops]
  if (stops.length < 2) return null

  const leave = s2.stops.length ? s2.end : day2End
  const end = leave + ride.hours * HOUR
  const w = briefAt(P.ctx.weather, d, arrive, leave)
  const mean = others.slice(0, 4).reduce((a, r) => a + r.sc.score, 0) / Math.min(4, others.length)
  let score = mean + destBase(d, ride, arrive, P, reasons) + weatherAdjust(w, reasons)
  // Đi hai ngày thì quãng đường 3 đến 6 tiếng là vừa đẹp.
  if (ride.hours > 6) score -= (ride.hours - 6) * 5
  if (d.region === 'near') score -= 6
  for (const r of others.slice(0, 2))
    reasons.push(
      ...r.sc.reasons.filter((x) => x.w >= 8 && !x.text.startsWith('Trời') && !x.text.startsWith('Đẹp nhất')),
    )

  return {
    id: `o:${d.id}`,
    kind: 'overnight',
    destId: d.id,
    title: d.name,
    subtitle: `2 ngày 1 đêm · ${Math.round(ride.km)} km`,
    stops,
    start: ask.start,
    end,
    km: ride.km * 2 + s1.km + s2.km,
    rideMin: Math.round(ride.hours * 120) + s1.rideMin + s2.rideMin,
    cost: sumCost([...s1.places, ...s2.places]),
    weather: w,
    reasons: topReasons(reasons),
    score,
  }
}

function cityCandidates(ask: Ask, P: Prep, span: 'short' | 'half' | 'day', limit: number): Keo[] {
  const home = P.ctx.home
  const radius = span === 'short' ? 10 : 22
  const distWeight = span === 'short' ? 1.3 : 0.6
  let pool = P.city.map((p) => ({ p, air: haversine(home, p) })).filter((x) => x.air <= radius)
  if (pool.length < 15) pool = P.city.map((p) => ({ p, air: haversine(home, p) })).filter((x) => x.air <= radius * 1.8)

  const scored: { p: Place; sc: Scored }[] = []
  for (const { p, air } of pool) {
    const km = air * 1.3
    const arrive = ask.start + rideMinutes(km) * 60_000
    const sc = scorePlace(p, arrive, Math.min(p.dur, STAY_CAP[span] + 0.5), ask, P, km, distWeight)
    if (!sc) continue
    if (P.seen.has(`c:${p.id}`)) sc.score -= 60
    scored.push({ p, sc })
  }
  scored.sort((a, b) => b.sc.score - a.sc.score)

  const out: Keo[] = []
  for (const { p, sc } of scored.slice(0, limit)) {
    const k = buildCity(p, sc, ask, P, span)
    if (k) out.push(k)
  }
  return out
}

/** Chọn n kèo khác nhau về loại hình và khu vực, không lấy toàn một kiểu. */
function pickDiverse(cands: Keo[], n: number, P: Prep): Keo[] {
  const pool = [...cands]
  const out: Keo[] = []
  const catOf = (k: Keo) => P.byId.get(k.stops[0]?.placeId)?.cat
  const anchorCat = (k: Keo) => (k.kind === 'city' ? P.byId.get(k.id.slice(2))?.cat : catOf(k))
  const areaOf = (k: Keo) => (k.kind === 'city' ? P.byId.get(k.id.slice(2))?.area : k.destId)
  while (out.length < n && pool.length) {
    let bestI = 0
    let bestS = -Infinity
    for (let i = 0; i < pool.length; i++) {
      const k = pool[i]
      let s = k.score
      for (const o of out) {
        if (anchorCat(o) === anchorCat(k)) s -= 16
        if (areaOf(o) === areaOf(k)) s -= 22
        if (o.kind === k.kind && k.kind === 'city' && out.length >= 2) s -= 4
        // Không để hai kèo dùng chung một điểm dừng.
        const ids = new Set(o.stops.map((st) => st.placeId))
        if (k.stops.some((st) => ids.has(st.placeId))) s -= 30
      }
      if (s > bestS) {
        bestS = s
        bestI = i
      }
    }
    out.push(pool.splice(bestI, 1)[0])
  }
  return out
}

function allCandidates(ask: Ask, P: Prep): Keo[] {
  if (ask.span === 'short' || ask.span === 'half') return cityCandidates(ask, P, ask.span, 24)

  const out: Keo[] = []
  if (ask.span === 'day') {
    for (const d of P.ctx.dests) {
      if (d.region !== 'near') continue
      const k = buildTrip(d, ask, P)
      if (!k) continue
      if (P.seen.has(k.id)) k.score -= 60
      out.push(k)
    }
    // Thêm phương án chơi cả ngày trong phố, hữu ích khi các điểm xa đều dính mưa.
    for (const k of cityCandidates(ask, P, 'day', 8)) {
      k.score -= 8
      out.push(k)
    }
    return out
  }

  for (const d of P.ctx.dests) {
    if (d.region === 'near' && d.rideH < 1.75) continue
    const k = buildOvernight(d, ask, P)
    if (!k) continue
    if (P.seen.has(k.id)) k.score -= 60
    out.push(k)
  }
  return out
}

/** Bốc n kèo cho một yêu cầu. salt đổi thì ra bộ khác (dùng khi đổi kèo). */
export function suggest(ask: Ask, ctx: Ctx, n = 3, salt = 0): Keo[] {
  const P = prepare(ctx, ask, salt)
  const cands = allCandidates(ask, P).sort((a, b) => b.score - a.score)
  return pickDiverse(cands, n, P)
}

/** Dựng lại một kèo quanh một điểm chính cho trước (dùng cho phòng chơi chung và nút "đi chỗ này"). */
export function buildAround(anchorKey: string, ask: Ask, ctx: Ctx): Keo | null {
  const P = prepare(ctx, ask, 0)
  const [kind, id] = [anchorKey.slice(0, 1), anchorKey.slice(2)]
  if (kind === 'p') {
    const p = P.byId.get(id)
    if (!p) return null
    if (p.dest) {
      const d = ctx.dests.find((x) => x.id === p.dest)
      if (!d) return null
      return buildDest(d, ask, P)
    }
    const span = ask.span === 'overnight' ? 'day' : ask.span
    const km = roadKm(ctx.home, p)
    const sc = scorePlace(p, ask.start + rideMinutes(km) * 60_000, p.dur, ask, P, km, 0) ?? {
      score: 50,
      reasons: [],
      weather: null,
    }
    return buildCity(p, sc, ask, P, span) ?? singleStop(p, ask, P)
  }
  const d = ctx.dests.find((x) => x.id === id)
  return d ? buildDest(d, ask, P) : null
}

function buildDest(d: Destination, ask: Ask, P: Prep): Keo | null {
  if (ask.span === 'overnight' || d.region === 'far') {
    const start = hourOf(ask.start) > 9 ? atHour(ask.start + DAY, 6) : ask.start
    return buildOvernight(d, { ...ask, span: 'overnight', start }, P)
  }
  const start = hourOf(ask.start) > 9.5 ? atHour(ask.start + DAY, 6.5) : ask.start
  return buildTrip(d, { ...ask, span: 'day', start }, P) ?? buildOvernight(d, { ...ask, span: 'overnight', start }, P)
}

/** Phương án dự phòng: chỉ một điểm, khi không ghép được gì (ví dụ giờ đóng cửa không rõ). */
function singleStop(p: Place, ask: Ask, P: Prep): Keo {
  const km = roadKm(P.ctx.home, p)
  const min = rideMinutes(km)
  const arrive = ask.start + min * 60_000
  const end = arrive + p.dur * HOUR + min * 60_000
  return {
    id: `c:${p.id}`,
    kind: 'city',
    destId: null,
    title: p.name,
    subtitle: p.area,
    stops: [{ placeId: p.id, arrive, stay: p.dur }],
    start: ask.start,
    end,
    km: km * 2,
    rideMin: min * 2,
    cost: p.cost,
    weather: briefAt(P.ctx.weather, p, arrive, end),
    reasons: [],
    score: 50,
  }
}

/** Bộ bài cho phòng chơi chung: các điểm chính đa dạng để cả nhóm quẹt. */
export function buildDeck(ask: Ask, ctx: Ctx, n = 10): string[] {
  const P = prepare({ ...ctx, seen: [] }, ask, 7)
  const cands = allCandidates(ask, P).sort((a, b) => b.score - a.score)
  return pickDiverse(cands, n, P).map((k) => (k.kind === 'city' ? `p:${k.id.slice(2)}` : `d:${k.destId}`))
}

/** Các điểm cần lấy dự báo thời tiết: nhà và trung tâm từng vùng đến. */
export function weatherPoints(home: Home, dests: Destination[]): LatLng[] {
  return [home, HCM_CENTER, ...dests.map((d) => ({ lat: d.lat, lng: d.lng }))]
}
