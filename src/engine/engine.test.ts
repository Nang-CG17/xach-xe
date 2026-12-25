import { describe, expect, test } from 'vitest'
import { DAY, HOUR } from '../lib/time'
import type { Place, PlaceEvent, Visit } from '../types'
import { buildAround, buildDeck, suggest } from './index'
import { at, HOME, makeAsk, makeCtx, makeDest, makePlace, makeWeather } from './testkit'

const ids = (keos: { stops: { placeId: string }[] }[]) => keos.flatMap((k) => k.stops.map((s) => s.placeId))
const visit = (placeId: string, rating: number, daysAgo: number): Visit => ({
  id: `v-${placeId}`,
  placeId,
  at: at(9) - daysAgo * DAY,
  rating,
  note: '',
  hasPhoto: false,
})

/** Năm chỗ khác loại, khác khu, xa nhau quá tầm ghép để mỗi chỗ thành một kèo. */
const spread = (over: Partial<Place> = {}): Place[] =>
  (['cafe', 'food', 'nature', 'culture', 'fun'] as const).map((cat, i) =>
    makePlace(`p${i}`, { cat, area: `Quận ${i}`, lat: HOME.lat + 0.03 * (i - 2), ...over }),
  )

describe('không gợi ý chỗ không đi được', () => {
  test('đã đóng cửa hẳn, đã ẩn, đang nghỉ trong tuần', () => {
    const places = [
      makePlace('dong-han', { closed: '2026-12-01' }),
      makePlace('da-an'),
      makePlace('nghi-thu-7', { closedDays: [6] }),
      makePlace('mo'),
    ]
    expect(ids(suggest(makeAsk(), makeCtx({ places, hidden: ['da-an'] })))).toEqual(['mo'])
  })

  test('vùng phải đi tàu, máy bay chỉ hiện khi gõ đúng tên', () => {
    const dests = [
      makeDest('phu-quoc', { name: 'Phú Quốc', region: 'far', access: 'boat', rideH: 3, lat: 10.2, lng: 103.96 }),
    ]
    const places = ['a', 'b', 'c'].map((id) =>
      makePlace(id, { cat: 'nature', dest: 'phu-quoc', region: 'far', lat: 10.2, lng: 103.96 }),
    )
    const ctx = makeCtx({ dests, places })
    expect(suggest(makeAsk({ span: 'overnight', start: at(6) }), ctx)).toEqual([])
    const named = suggest(makeAsk({ span: 'overnight', start: at(6), text: 'muốn đi phú quốc' }), ctx)
    expect(named.map((k) => k.destId)).toEqual(['phu-quoc'])
    expect(named[0]?.reasons.join()).not.toContain('Chạy xe')
  })
})

describe('đã đi rồi', () => {
  const run = (v: Visit) => suggest(makeAsk(), makeCtx({ places: spread(), visits: [v] }), 5).map((k) => k.id)
  test('chỗ 2 sao hoặc vừa đi thì xếp cuối', () => {
    expect(run(visit('p0', 2, 300)).at(-1)).toBe('c:p0')
    expect(run(visit('p0', 5, 10)).at(-1)).toBe('c:p0')
  })
  test('chỗ 5 sao quay lại sau 45 ngày', () => {
    const [k] = suggest(makeAsk(), makeCtx({ places: [makePlace('p0')], visits: [visit('p0', 5, 46)] }))
    expect(k?.reasons).toContain('Chỗ quen bạn từng chấm cao')
    expect(k?.score).toBeGreaterThan(20)
  })
})

test('chỗ đã lưu muốn đi được ưu tiên kèm lý do', () => {
  const [k] = suggest(makeAsk(), makeCtx({ places: spread(), wishlist: ['p3'] }))
  expect(k?.id).toBe('c:p3')
  expect(k?.reasons).toContain('Bạn đã lưu muốn đi')
})

test('đổi kèo không lặp lại kèo đã hiện khi vẫn còn cái mới', () => {
  const places = Array.from({ length: 9 }, (_, i) =>
    makePlace(`q${i}`, { cat: 'cafe', area: `Khu ${i}`, lat: HOME.lat + 0.028 * (i - 4) }),
  )
  const ctx = makeCtx({ places })
  const seen: string[] = []
  for (let salt = 0; salt < 3; salt++) {
    const keos = suggest(makeAsk({ span: 'half' }), { ...ctx, seen: [...seen] }, 3, salt)
    expect(keos).toHaveLength(3)
    for (const k of keos) expect(seen).not.toContain(k.id)
    seen.push(...keos.map((k) => k.id))
  }
})

describe('thời tiết', () => {
  const places = [
    makePlace('ngoai-troi', { cat: 'nature', indoor: false, best: ['chieu'], vibes: ['chill', 'thien-nhien'] }),
    makePlace('co-mai', { cat: 'culture', indoor: true, best: ['sang'], area: 'Quận 3', lat: HOME.lat + 0.04 }),
  ]
  // Đã lưu muốn đi và đúng tâm trạng, tức là điểm rất cao nếu không mưa.
  const ask = makeAsk({ moods: ['chill', 'thien-nhien'] })
  const run = (rainP: number) =>
    suggest(ask, makeCtx({ places, wishlist: ['ngoai-troi'], weather: makeWeather([HOME], at(9), { rainP }) }))

  test('trời mưa thì kèo đầu không ở ngoài trời, dù chỗ đó điểm cao', () => {
    expect(run(80)[0]?.id).toBe('c:co-mai')
    expect(run(50)[0]?.id).toBe('c:co-mai')
  })
  test('trời khô thì kèo ngoài trời lên đầu', () => {
    expect(run(5)[0]?.id).toBe('c:ngoai-troi')
  })
  test('không có dự báo vẫn ra kèo, thời tiết để null', () => {
    const [k] = suggest(ask, makeCtx({ places }))
    expect(k?.weather).toBeNull()
  })
})

describe('sự kiện', () => {
  const event = (over: Partial<PlaceEvent> = {}): PlaceEvent => {
    const { best: _b, months: _m, closedDays: _c, geo: _g, srcDate: _s, closed: _x, ...rest } = makePlace('le-hoi')
    return { ...rest, cat: 'fun', start: '2026-12-26', end: '2026-12-27', placeId: null, sure: true, ...over }
  }
  test('đúng ngày thì lên đầu và nói rõ tới hôm nào', () => {
    const [k] = suggest(makeAsk(), makeCtx({ places: spread(), events: [event()] }))
    expect(k?.id).toBe('c:le-hoi')
    expect(k?.reasons).toContain('Chỉ có tới 27/12')
  })
  test('chưa tới ngày hoặc đã qua thì không hiện', () => {
    for (const [start, end] of [
      ['2026-12-28', '2026-12-30'],
      ['2026-12-20', '2026-12-25'],
    ] as const) {
      const keos = suggest(makeAsk(), makeCtx({ places: spread(), events: [event({ start, end })] }), 5)
      expect(ids(keos)).not.toContain('le-hoi')
    }
  })
  test('diễn ra ở một chỗ có trong kho thì không hiện cả hai', () => {
    const got = ids(suggest(makeAsk(), makeCtx({ places: spread(), events: [event({ placeId: 'p1' })] }), 6))
    expect(got).toContain('le-hoi')
    expect(got).not.toContain('p1')
  })
})

describe('bốc kèo quanh một chỗ', () => {
  const dest = makeDest('vung-tau')
  const inDest = (id: string, over: Partial<Place> = {}) =>
    makePlace(id, { cat: 'nature', dest: 'vung-tau', region: 'near', lat: dest.lat, lng: dest.lng, ...over })

  test('chỗ được chọn luôn có trong kèo, kể cả khi điểm thấp nhất vùng', () => {
    const places = [
      ...['a', 'b', 'c', 'd'].map((id) => inDest(id, { vibes: ['chill'] })),
      inDest('chon', { who: ['gia-dinh'], months: [6] }),
    ]
    const k = buildAround('p:chon', makeAsk({ span: 'day', start: at(6.5) }), makeCtx({ places, dests: [dest] }))
    expect(k?.stops.map((s) => s.placeId)).toContain('chon')
  })
  test('chỗ đang đóng cửa vào giờ đó vẫn ra kèo một điểm', () => {
    const places = [makePlace('dem', { open: [18, 23] })]
    const k = buildAround('p:dem', makeAsk({ start: at(8) }), makeCtx({ places }))
    expect(k?.stops).toHaveLength(1)
  })
  test('bộ bài chơi chung: khoá nào cũng dựng lại được thành kèo', () => {
    const ctx = makeCtx({ places: spread() })
    const deck = buildDeck(makeAsk(), ctx, 5)
    expect(new Set(deck).size).toBe(5)
    for (const key of deck) expect(buildAround(key, makeAsk(), ctx)).not.toBeNull()
  })
})

test('kèo qua đêm quá xa thì nói thẳng nên đi 3 ngày', () => {
  const far = makeDest('da-lat', { region: 'far', lat: 11.94, lng: 108.44, km: 305, rideH: 8 })
  const places = ['a', 'b', 'c'].map((id) =>
    makePlace(id, { cat: 'nature', dest: 'da-lat', region: 'far', lat: far.lat, lng: far.lng }),
  )
  const [k] = suggest(makeAsk({ span: 'overnight', start: at(6) }), makeCtx({ places, dests: [far] }))
  expect(k?.reasons[0]).toContain('3 ngày')
  expect((k?.stops ?? []).some((s) => s.day === 2)).toBe(true)
})

test('giữa buổi rời chỗ cuối và giờ về nhà chỉ có quãng đường về', () => {
  const [k] = suggest(makeAsk(), makeCtx({ places: [makePlace('x', { lat: HOME.lat + 0.02 })] }))
  const last = k?.stops.at(-1)
  expect(last).toBeDefined()
  if (!k || !last) return
  const back = k.end - (last.arrive + last.stay * HOUR)
  expect(back).toBeGreaterThan(0)
  expect(back).toBeLessThan(20 * 60_000)
})
