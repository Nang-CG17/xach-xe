import { describe, expect, test } from 'vitest'
import { HOUR, hourOf } from '../lib/time'
import type { Place } from '../types'
import { suggest } from './index'
import { countUnpriced, overBudget, sumCost } from './score'
import { at, HOME, makeAsk, makeCtx, makeDest, makePlace, makeWeather } from './testkit'

const near = (id: string, over: Partial<Place> = {}): Place =>
  makePlace(id, { region: 'near', dest: 'nui', lat: 10.35, lng: 107.08, cat: 'nature', indoor: false, ...over })
const hike = near('leo', { cat: 'activity', tags: ['leo núi'], open: null, dur: 5, best: ['sang-som', 'chieu'] })
const beach = near('bien', { best: ['sang'], dur: 2 })
const camp = near('trai', { cat: 'activity', tags: ['cắm trại'], open: null, dur: 5, best: ['chieu', 'sang-som'] })
const trip = (places: Place[], span: 'day' | 'overnight', hour: number) =>
  suggest(makeAsk({ span, start: at(hour) }), makeCtx({ places, dests: [makeDest('nui')] })).find(
    (k) => k.destId === 'nui',
  )

describe('leo núi', () => {
  test('đi đầu ngày, đủ thời gian và xong trước 16 giờ', () => {
    const k = trip([beach, hike], 'day', 6)
    const first = k?.stops[0]
    expect(first?.placeId).toBe('leo')
    expect(first?.stay).toBeGreaterThanOrEqual(4)
    expect(hourOf((first?.arrive ?? 0) + (first?.stay ?? 0) * HOUR)).toBeLessThanOrEqual(16)
  })
  test('nắng gắt thì chỉ leo khi xong trước lúc đứng bóng', () => {
    const hot = makeWeather([HOME, { lat: 10.35, lng: 107.08 }], at(0), { rainP: 0, temp: 39 })
    const ids = (hour: number) =>
      suggest(
        makeAsk({ span: 'day', start: at(hour) }),
        makeCtx({ places: [beach, { ...hike, dur: 4 }], dests: [makeDest('nui')], weather: hot }),
      )
        .find((k) => k.destId === 'nui')
        ?.stops.map((s) => s.placeId)
    expect(ids(5)).toContain('leo')
    expect(ids(7.5)).not.toContain('leo')
  })
  test('tới trễ quá thì bỏ, không cắt ngắn', () => {
    const k = trip([beach, hike], 'day', 10)
    expect(k?.stops.map((s) => s.placeId)).toEqual(['bien'])
  })
})

test('leo núi xong đã quá trưa thì đi ăn trước, dù bãi biển gần hơn', () => {
  const short = { ...hike, dur: 3 }
  const lunch = near('quan', { cat: 'food', best: ['trua', 'toi'], open: [9, 21], dur: 1, lat: 10.42, lng: 107.12 })
  const sea = near('bien-chieu', { best: ['chieu'], dur: 2.5, lat: 10.351 })
  const sea2 = near('bien-toi', { best: ['chieu'], dur: 2.5, lat: 10.352 })
  const stops = trip([short, lunch, sea, sea2], 'day', 8.5)?.stops.map((s) => s.placeId)
  expect(stops?.slice(0, 2)).toEqual(['leo', 'quan'])
})

test('quán chỉ bán tối và chưa rõ giờ vẫn được xếp vào bữa tối', () => {
  const hotpot = near('lau', { cat: 'food', best: ['toi'], open: null, dur: 1 })
  const s = trip([beach, near('ho'), hotpot], 'overnight', 7)?.stops.find((x) => x.placeId === 'lau')
  expect(hourOf(s?.arrive ?? 0)).toBeGreaterThanOrEqual(18)
})

test('chơi xong sớm thì về, không ngồi đợi nhiều tiếng chỉ để ăn tối', () => {
  const close = { lat: HOME.lat + 0.15, lng: HOME.lng }
  const hotpot = near('lau', { ...close, cat: 'food', best: ['toi'], open: null, dur: 1 })
  const temple = near('chua', { ...close, best: ['sang'], open: [6, 17], dur: 2 })
  const dest = { ...makeDest('nui'), ...close, km: 20, rideH: 0.7 }
  const plan = (start: number) =>
    suggest(makeAsk({ span: 'day', start: at(start) }), makeCtx({ places: [temple, hotpot], dests: [dest] }))
      .find((k) => k.destId === 'nui')
      ?.stops.map((s) => s.placeId)
  expect(plan(7)).toEqual(['chua'])
  expect(plan(14)).toEqual(['chua', 'lau'])
})

test('tới nơi gần trưa thì vào chỗ có mái che luôn, không ngồi đợi tới 14 giờ', () => {
  const museum = near('bao-tang', { cat: 'culture', indoor: true, best: ['sang', 'chieu'], open: [7, 18], dur: 1 })
  const s = trip([museum], 'day', 9.5)?.stops[0]
  expect(hourOf(s?.arrive ?? 0)).toBeLessThan(13)
})

describe('cắm trại', () => {
  test('không có trong chuyến đi về trong ngày', () => {
    expect(trip([beach, camp], 'day', 6)?.stops.map((s) => s.placeId)).toEqual(['bien'])
  })
  test('đi qua đêm thì dựng lều chiều ngày đầu', () => {
    const s = trip([beach, camp, near('ho')], 'overnight', 6)?.stops.find((x) => x.placeId === 'trai')
    expect(s?.day).toBe(1)
    expect(hourOf(s?.arrive ?? 0)).toBeGreaterThanOrEqual(14)
  })
})

test('sau 23 giờ thì công viên xếp sau quán có mái che', () => {
  const park = makePlace('park', { cat: 'nature', indoor: false, best: ['chieu', 'toi'], lat: HOME.lat + 0.03 })
  const bar = makePlace('bar', { best: ['toi'], lat: HOME.lat - 0.03 })
  const order = (hour: number) =>
    suggest(makeAsk({ start: at(hour) }), makeCtx({ places: [park, bar] })).map((k) => k.id)
  expect(order(23.5)[0]).toBe('c:bar')
})

test('ngân sách tính cho cả kèo', () => {
  expect(overBudget([300, 500], 300)).toBeLessThan(0)
  expect(overBudget([350, 500], 300)).toBeLessThan(overBudget([300, 500], 300))
  expect(overBudget([50, 100], 300)).toBe(0)
  expect(overBudget(null, 300)).toBe(0)
  expect(overBudget([300, 500], null)).toBe(0)
})

test('có quán chưa rõ giá thì không được ghi là miễn phí', () => {
  const free = makePlace('cong-vien', { cost: [0, 0] })
  const paid = makePlace('ve', { cost: [30, 50] })
  const unknown = makePlace('quan', { cost: null })
  expect(sumCost([free, free])).toEqual([0, 0])
  expect(sumCost([free, unknown])).toBeNull()
  expect(sumCost([free, paid, unknown])).toEqual([30, 50])
  expect(countUnpriced([free, paid, unknown])).toBe(1)
})

test('đi nửa ngày thì ưu tiên chỗ chơi được lâu hơn, không đưa kèo một tiếng đã về', () => {
  const lone = makePlace('lone', { cat: 'culture', dur: 1, lat: 10.72, lng: 106.72, vibes: ['chill', 'van-hoa'] })
  const main = makePlace('main', { cat: 'culture', dur: 2, lat: 10.79, lng: 106.69 })
  const cafe = makePlace('cafe', { cat: 'cafe', dur: 1.5, lat: 10.795, lng: 106.695 })
  const ctx = makeCtx({ places: [lone, main, cafe] })
  const [first] = suggest(makeAsk({ span: 'half', moods: ['chill'] }), ctx)
  expect(first?.stops.length).toBeGreaterThan(1)
  expect(first?.stops.map((s) => s.placeId)).not.toContain('lone')
})

test('nắng 37 độ hay mưa to thì giữa trưa không ghép công viên vào kèo, trời mát thì được', () => {
  const cafe = makePlace('cafe', { cat: 'cafe', indoor: true, dur: 1 })
  const park = makePlace('cong-vien', { cat: 'nature', indoor: false, dur: 1, open: [0, 24] })
  const mall = makePlace('bao-tang', { cat: 'culture', indoor: true, dur: 1 })
  const middayStops = (temp: number, rainP = 0) =>
    [0, 1, 2, 3].flatMap((seed) =>
      suggest(
        makeAsk({ span: 'half', start: at(11) }),
        makeCtx({ places: [cafe, park, mall], weather: makeWeather([HOME], at(0), { rainP, temp }) }),
        3,
        seed,
      )
        // Kho chỉ có 3 chỗ nên công viên có thể tự làm điểm chính; ở đây xét lúc nó được ghép thêm.
        .filter((k) => k.id !== 'c:cong-vien')
        .flatMap((k) => k.stops.filter((s) => s.placeId === 'cong-vien' && hourOf(s.arrive) < 15.5)),
    ).length
  expect(middayStops(37)).toBe(0)
  expect(middayStops(27, 85)).toBe(0)
  expect(middayStops(29)).toBeGreaterThan(0)
})

test('đi xa ngày nắng gắt: chỗ phơi nắng dời qua chiều mát, trưa vào chỗ có mái che', () => {
  const spot = { lat: 10.35, lng: 107.08 }
  const falls = near('thac', { best: ['trua'], open: [0, 24], dur: 1 })
  const museum = near('bao-tang', { cat: 'culture', indoor: true, best: ['trua'], open: [6, 21], dur: 1.5 })
  const hours = (temp: number) => {
    const weather = makeWeather([HOME, spot], at(0), { rainP: 0, temp })
    const ctx = makeCtx({ places: [falls, museum], dests: [makeDest('nui')], weather })
    const k = suggest(makeAsk({ span: 'day', start: at(7) }), ctx).find((x) => x.destId === 'nui')
    return new Map(k?.stops.map((s) => [s.placeId, hourOf(s.arrive)]))
  }
  expect(hours(29).get('thac')).toBeLessThan(15.5)
  expect(hours(39).get('thac')).toBeGreaterThanOrEqual(15.5)
  expect(hours(39).get('bao-tang')).toBeLessThan(15.5)
})

test('trời tối thì không rủ ra chỗ vắng chỉ hợp ban ngày', () => {
  const wild = { cat: 'nature' as const, indoor: false, open: [0, 24] as [number, number] }
  const places = [
    makePlace('duong-rung', { ...wild, best: ['sang', 'chieu'] }),
    makePlace('bo-ke', { ...wild, best: ['chieu', 'hoang-hon'] }),
    ...['a', 'b', 'c'].map((id) => makePlace(id, { best: ['toi'] })),
  ]
  const ids = (hour: number) =>
    [0, 1, 2, 3].flatMap((seed) =>
      suggest(makeAsk({ span: 'short', start: at(hour) }), makeCtx({ places }), 3, seed).flatMap((k) =>
        k.stops.map((s) => s.placeId),
      ),
    )
  expect(ids(19)).not.toContain('duong-rung')
  expect(ids(9)).toContain('duong-rung')
})

describe('ý riêng của người dùng', () => {
  const pool = Array.from({ length: 24 }, (_, i) => makePlace(`p${i}`, { cat: i % 2 ? 'food' : 'cafe' }))
  const mine = makePlace('cua-minh', { cat: 'culture' })
  const draw = (over: Partial<Parameters<typeof makeCtx>[0]>, places = [...pool, mine]) =>
    [0, 1, 2, 3].flatMap((seed) =>
      suggest(makeAsk({ span: 'short', start: at(14) }), makeCtx({ places, ...over }), 3, seed),
    )
  test('chỗ muốn đi được ưu tiên và nói rõ vì sao', () => {
    const got = draw({ wishlist: ['cua-minh'] }).filter((k) => k.id === 'c:cua-minh')
    expect(got.length).toBe(4)
    expect(got[0]?.reasons).toContain('Bạn đã lưu muốn đi')
  })
  test('chỗ đã ẩn không bao giờ hiện, kể cả làm chặng ghép thêm', () => {
    const hidden = pool.slice(0, 20).map((p) => p.id)
    const seen = draw({ hidden }).flatMap((k) => k.stops.map((s) => s.placeId))
    expect(seen.filter((id) => hidden.includes(id))).toEqual([])
  })
  test('chỗ tự thêm bốc ra được', () => {
    const got = draw({}, [...pool, { ...mine, custom: true }]).find((k) => k.id === 'c:cua-minh')
    expect(got?.reasons).toContain('Chỗ bạn tự thêm')
  })
})
