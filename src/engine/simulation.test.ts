import { describe, expect, test } from 'vitest'
import { loadCatalog } from '../../scripts/data/load.ts'
import { AREAS, haversine, mulberry32 } from '../lib/geo'
import { isOpenAt } from '../lib/hours'
import { HOUR, hourOf, startOfDay } from '../lib/time'
import { briefAt } from '../lib/weather'
import type { Ask, Keo, Place, Span, Vibe, Who } from '../types'
import { eventAsPlace } from './context'
import { suggest, weatherPoints } from './index'
import { isHarsh } from './score'
import { at, makeCtx, makeWeather } from './testkit'

const N = 500
const catalog = loadCatalog()
const byId = new Map<string, Place>()
for (const p of catalog.places) byId.set(p.id, p)
for (const e of catalog.events) byId.set(e.id, eventAsPlace(e))

const SPANS: Span[] = ['short', 'half', 'day', 'overnight']
const WHO: Who[] = ['solo', 'doi', 'ban', 'gia-dinh']
const MOODS: Vibe[] = ['chill', 'lang-man', 'van-dong', 'an-uong', 'yen-tinh', 'thien-nhien', 'van-hoa', 'ngam-canh']
const TEXTS = ['', '', '', '', 'chỗ yên tĩnh ngắm hoàng hôn', 'đi biển', 'ăn gì dưới 200k', 'cà phê đẹp']
/** Giờ về muộn nhất so với giờ đi, tính bằng tiếng. */
const MAX_HOURS: Record<Span, number> = { short: 4.25, half: 7, day: 15, overnight: 45 }

function randomCase(i: number) {
  const rng = mulberry32(1000 + i)
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)] as T
  const span = pick(SPANS)
  const area = pick(AREAS)
  const day = 1 + Math.floor(rng() * 28)
  const month = pick([1, 2, 4, 7, 10, 12])
  const year = month === 12 ? 2026 : 2027
  const hour = span === 'overnight' ? 6 : span === 'day' ? 6.5 : Math.round((6.5 + rng() * 13.5) * 4) / 4
  const ask: Ask = {
    span,
    start: at(hour, day, month, year),
    who: pick(WHO),
    moods: rng() < 0.5 ? [] : [pick(MOODS)],
    budget: rng() < 0.25 ? pick([100, 200, 500]) : null,
    text: pick(TEXTS),
  }
  const home = { label: area.name, lat: area.lat, lng: area.lng }
  const rainP = pick([null, 5, 35, 60, 90])
  const points = weatherPoints(home, catalog.destinations)
  const ctx = makeCtx({
    places: catalog.places,
    dests: catalog.destinations,
    events: catalog.events,
    home,
    now: ask.start - HOUR,
    weather: rainP === null ? null : makeWeather(points, ask.start, { rainP, temp: pick([29, 33, 36]) }),
  })
  return { ask, ctx, rainP, name: `#${i} ${span} ${area.name} ${hour}h ${day}/${month} mưa ${rainP}` }
}

function problemsOf(keos: Keo[], c: ReturnType<typeof randomCase>): string[] {
  const { ask, rainP } = c
  const bad: string[] = []
  if (keos.length !== 3) bad.push(`ra ${keos.length} kèo`)
  if (new Set(keos.map((k) => k.id)).size !== keos.length) bad.push('hai kèo giống nhau')
  for (const k of keos) {
    if (new Set(k.stops.map((s) => s.placeId)).size !== k.stops.length) bad.push(`${k.id}: ghé một chỗ hai lần`)
    let free = k.start
    for (const s of k.stops) {
      const p = byId.get(s.placeId)
      if (!p) {
        bad.push(`${k.id}: chỗ không có ${s.placeId}`)
        continue
      }
      if (p.closed) bad.push(`${k.id}: ${p.id} đã đóng hẳn`)
      if (!isOpenAt(p, s.arrive, Math.min(s.stay, 0.75))) bad.push(`${k.id}: ${p.id} đóng cửa lúc ${hourOf(s.arrive)}h`)
      if (s.arrive < free) bad.push(`${k.id}: tới ${p.id} trước khi rời chỗ trước`)
      if (s.stay <= 0) bad.push(`${k.id}: ở ${p.id} ${s.stay} tiếng`)
      const sky = briefAt(c.ctx.weather, p, s.arrive, s.arrive + HOUR)
      if (k.kind !== 'city' && isHarsh(p, s.arrive, sky)) bad.push(`${k.id}: phơi ở ${p.id} lúc ${hourOf(s.arrive)}h`)
      free = s.arrive + s.stay * HOUR
    }
    if (k.end < free) bad.push(`${k.id}: về nhà trước khi chơi xong`)
    if ((k.end - k.start) / HOUR > MAX_HOURS[ask.span]) {
      bad.push(`${k.id}: dài ${((k.end - k.start) / HOUR).toFixed(1)} tiếng`)
    }
    if (ask.span !== 'overnight' && k.kind === 'overnight') bad.push(`${k.id}: kèo qua đêm khi chỉ đi trong ngày`)
    if (ask.span === 'day' && startOfDay(k.end) !== startOfDay(k.start)) bad.push(`${k.id}: về sau nửa đêm`)
    if (!Number.isFinite(k.score + k.km + k.rideMin)) bad.push(`${k.id}: số không hợp lệ`)
    if (k.reasons.length === 0) bad.push(`${k.id}: không có lý do`)
  }
  const first = keos[0]
  if (rainP !== null && rainP >= 50 && first?.kind === 'city') {
    const anchor = byId.get(first.id.slice(2))
    // Chỉ tha khi quanh đó thật sự không còn chỗ nào có mái che (ví dụ Cần Giờ lúc chiều tối).
    const roofed = suggest(ask, c.ctx, 99).some((k) => k.kind === 'city' && byId.get(k.id.slice(2))?.indoor !== false)
    if (anchor?.indoor === false && roofed) bad.push(`mưa ${rainP}% mà kèo đầu ở ngoài trời: ${anchor.id}`)
  }
  return bad
}

describe(`mô phỏng ${N} yêu cầu trên dữ liệu thật`, () => {
  const cases = Array.from({ length: N }, (_, i) => randomCase(i))
  const results = cases.map((c) => ({ c, keos: suggest(c.ask, c.ctx) }))

  test('kèo nào cũng đi được thật', () => {
    const bad = results.flatMap(({ c, keos }) => problemsOf(keos, c).map((p) => `${c.name}: ${p}`))
    expect(bad.slice(0, 25)).toEqual([])
  })

  // Máy CI chậm hơn máy thường khoảng ba lần nên cho thêm giờ, số ca vẫn giữ nguyên.
  test('đổi kèo ba lần: mỗi lần một bộ khác', () => {
    const bad: string[] = []
    for (const { c, keos } of results.slice(0, 120)) {
      const seen = keos.map((k) => k.id)
      // Không phụ thuộc lần đổi nên chỉ tính một lần, máy CI chậm hơn máy thường vài lần.
      const total = suggest(c.ask, c.ctx, 99).length
      for (let salt = 1; salt <= 3; salt++) {
        const next = suggest(c.ask, { ...c.ctx, seen: [...seen] }, 3, salt).map((k) => k.id)
        // Bốc hết sạch mọi kèo có thể ra thì đành quay lại cái cũ.
        const exhausted = total <= new Set(seen).size
        if (!exhausted && next.some((id) => seen.includes(id)) && total >= seen.length + 3) {
          bad.push(`${c.name}: lần đổi ${salt} lặp lại dù còn kèo mới`)
        }
        if (!exhausted && next.every((id) => seen.slice(-3).includes(id)))
          bad.push(`${c.name}: lần đổi ${salt} y hệt lần trước`)
        seen.push(...next)
      }
    }
    expect(bad).toEqual([])
  }, 30_000)

  test('không vài chỗ chiếm hết: 500 lượt phải ra nhiều chỗ khác nhau', () => {
    const counts = new Map<string, number>()
    for (const { keos } of results) for (const k of keos) counts.set(k.id, (counts.get(k.id) ?? 0) + 1)
    expect(counts.size).toBeGreaterThan(120)
    expect(Math.max(...counts.values())).toBeLessThan(N * 0.25)
  })

  test('kèo đi trong ngày: vùng đến không bị xếp ngoài tầm', () => {
    for (const { c, keos } of results) {
      for (const k of keos.filter((x) => x.kind === 'trip')) {
        const d = catalog.destinations.find((x) => x.id === k.destId)
        expect(d && haversine(c.ctx.home, d)).toBeLessThan(170)
      }
    }
  })
})
