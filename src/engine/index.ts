import { HCM_CENTER, rideMinutes, roadKm } from '../lib/geo'
import { isOpenAt } from '../lib/hours'
import { atHour, DAY, HOUR, hourOf } from '../lib/time'
import { briefAt, type WeatherData } from '../lib/weather'
import type { Ask, Destination, Home, Keo, LatLng, Place, WeatherBrief } from '../types'
import { buildCity, cityCandidates } from './city'
import { type Ctx, type Prep, prepare } from './context'
import { pickDiverse } from './diverse'
import { buildOvernight } from './overnight'
import { scorePlace } from './score'
import { buildTrip, isNamed } from './trip'

export type { Ctx } from './context'
export { VIBE_LABEL } from './score'

const CITY_LIMIT = 40
/** Gần quá thì ngủ lại làm gì. */
const MIN_OVERNIGHT_H = 1.75

function candidates(ask: Ask, P: Prep): Keo[] {
  // Vùng phải đi tàu, máy bay, xe khách chỉ hiện khi người dùng gõ đúng tên.
  const dests = P.ctx.dests.filter((d) => d.access === 'moto' || isNamed(d, P))
  let out: Keo[]
  if (ask.span === 'short' || ask.span === 'half') {
    out = cityCandidates(ask, P, ask.span, CITY_LIMIT)
  } else if (ask.span === 'day') {
    const trips = dests.filter((d) => d.region === 'near').flatMap((d) => buildTrip(d, ask, P) ?? [])
    // Chơi cả ngày trong phố là đường lui khi các vùng xa đều dính mưa.
    const city = cityCandidates(ask, P, 'day', 12).map((k) => ({ ...k, score: k.score - 8 }))
    out = [...trips, ...city]
  } else {
    out = dests
      .filter((d) => d.region === 'far' || d.rideH >= MIN_OVERNIGHT_H)
      .flatMap((d) => buildOvernight(d, ask, P) ?? [])
  }
  return out.sort((a, b) => b.score - a.score)
}

/** Bốc n kèo. Đổi kèo thì tăng salt và đưa các kèo đã hiện vào ctx.seen: hết cái mới thì mới quay lại cái cũ. */
export function suggest(ask: Ask, ctx: Ctx, n = 3, salt = 0): Keo[] {
  const P = prepare(ctx, ask, salt)
  const all = candidates(ask, P)
  const fresh = all.filter((k) => !P.seen.has(k.id))
  const out = pickDiverse(fresh, n, P)
  if (out.length < n) {
    const rest = all.filter((k) => P.seen.has(k.id))
    out.push(...pickDiverse(rest, n - out.length, P))
  }
  return out
}

/** Dựng kèo quanh một điểm cho trước, chắc chắn có điểm đó, không thì null. key: "p:<id địa điểm>" hoặc "d:<id vùng đến>". */
export function buildAround(key: string, ask: Ask, ctx: Ctx): Keo | null {
  const id = key.slice(2)
  // Đã chọn đích danh thì chỗ đang ẩn vẫn tính.
  const P = prepare({ ...ctx, hidden: ctx.hidden.filter((x) => x !== id) }, ask, 0)
  if (key.startsWith('d:')) {
    const d = ctx.dests.find((x) => x.id === id)
    return d ? buildDest(d, ask, P) : null
  }
  const p = P.byId.get(id)
  if (!p) return null
  if (p.dest) {
    const d = ctx.dests.find((x) => x.id === p.dest)
    if (!d) return null
    P.must.add(id)
    const list = P.byDest.get(d.id) ?? []
    if (!list.includes(p)) P.byDest.set(d.id, [...list, p])
    const keo = ask.span === 'day' && d.region === 'near' ? buildTrip(d, ask, P) : buildDest(d, ask, P)
    return keo?.stops.some((s) => s.placeId === id) ? keo : null
  }
  const span = ask.span === 'overnight' ? 'day' : ask.span
  const start = waitForOpening(p, ask.start, rideMinutes(roadKm(ctx.home, p)) * 60_000)
  const s = scorePlace(p, start + rideMinutes(roadKm(ctx.home, p)) * 60_000, p.dur, ask, P)
  return (s && buildCity(p, s, { ...ask, start }, P, span)) ?? singleStop(p, { ...ask, start }, P)
}

/** Tới nơi mà còn vài tiếng nữa mới mở cửa thì dời giờ đi cho vừa. */
const MAX_DELAY_H = 4

function waitForOpening(p: Place, start: number, rideMs: number): number {
  const arrive = start + rideMs
  if (!p.open || p.open[0] >= 24 || isOpenAt(p, arrive, p.dur)) return start
  const opens = atHour(arrive, p.open[0])
  if (opens <= arrive || opens - arrive > MAX_DELAY_H * HOUR) return start
  // Giờ đi tròn 5 phút cho dễ nhớ, trừ khi vậy là trễ suất diễn.
  const later = Math.ceil((opens - rideMs) / 300_000) * 300_000
  return isOpenAt(p, later + rideMs, p.dur) ? later : isOpenAt(p, opens, p.dur) ? opens - rideMs : start
}

function buildDest(d: Destination, ask: Ask, P: Prep): Keo | null {
  const early = (hour: number) => (hourOf(ask.start) > 9.5 ? atHour(ask.start + DAY, hour) : ask.start)
  const overnight = () => buildOvernight(d, { ...ask, span: 'overnight', start: early(6) }, P)
  if (ask.span === 'overnight' || d.region === 'far') return overnight()
  return buildTrip(d, { ...ask, span: 'day', start: early(6.5) }, P) ?? overnight()
}

/** Đường lui khi không ghép được gì, ví dụ chỗ này đang đóng cửa vào giờ đã chọn. */
function singleStop(p: Place, ask: Ask, P: Prep): Keo | null {
  const km = roadKm(P.ctx.home, p)
  const min = rideMinutes(km)
  const arrive = ask.start + min * 60_000
  const event = P.events.get(p.id)
  // Sai giờ thì còn cảnh báo được, chứ sai ngày thì tới nơi không có gì.
  if (event && (arrive < event.from || arrive >= event.to)) return null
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
    unpriced: p.cost ? 0 : 1,
    weather: briefAt(P.ctx.weather, p, arrive, end),
    reasons: [],
    score: 0,
  }
}

/** Bộ bài cho phòng chơi chung: khoá dùng được với buildAround. */
export function buildDeck(ask: Ask, ctx: Ctx, n = 10): string[] {
  const P = prepare({ ...ctx, seen: [] }, ask, 7)
  return pickDiverse(candidates(ask, P), n, P).map((k) => (k.kind === 'city' ? `p:${k.id.slice(2)}` : `d:${k.destId}`))
}

/** Các điểm cần dự báo: nhà, trung tâm và từng vùng đến. */
export function weatherPoints(home: Home, dests: Destination[]): LatLng[] {
  return [home, HCM_CENTER, ...dests.map(({ lat, lng }) => ({ lat, lng }))]
}

/** Thời tiết của một kèo đã bốc theo dự báo mới nhất, tính đúng khung giờ như lúc bốc. Null khi chưa có dự báo. */
export function briefFor(keo: Keo, at: LatLng, data: WeatherData | null): WeatherBrief | null {
  const last = keo.stops.at(-1)
  if (keo.kind === 'city' || !last) return briefAt(data, at, keo.start, keo.end)
  return briefAt(data, at, keo.stops[0]?.arrive ?? keo.start, last.arrive + last.stay * HOUR)
}
