import { describe, expect, test } from 'vitest'
import { at, makePlace } from '../../engine/testkit'
import type { Keo, Place } from '../../types'
import { byDay, freeBefore, missingMeals, packing, upcoming } from './plan'

const spots = new Map<string, Place>(
  [
    makePlace('quan', { cat: 'food' }),
    makePlace('nui', { cat: 'activity', indoor: false, tags: ['leo núi'] }),
    makePlace('bien', { cat: 'nature', indoor: false, tags: ['bãi tắm'] }),
    makePlace('cafe'),
  ].map((p) => [p.id, p]),
)
const keo = (over: Partial<Keo>): Keo => ({
  id: 't:x',
  kind: 'trip',
  destId: 'x',
  title: 'X',
  subtitle: '',
  stops: [{ placeId: 'cafe', arrive: at(9), stay: 1 }],
  start: at(6.5),
  end: at(20.5),
  km: 100,
  rideMin: 200,
  cost: null,
  unpriced: 1,
  weather: null,
  reasons: [],
  score: 0,
  ...over,
})
const sky = (rainP: number, uvMax: number) => ({ rainP, rainMm: 0, tempMin: 26, tempMax: 33, uvMax, code: 1 })

describe('nhắc ăn dọc đường', () => {
  test('đi cả ngày không có quán nào thì nhắc cả trưa lẫn tối', () => {
    expect(missingMeals(keo({}), spots)).toEqual(['bữa trưa', 'bữa tối'])
  })
  test('có quán đúng bữa thì thôi', () => {
    const stops = [
      { placeId: 'quan', arrive: at(11.5), stay: 1 },
      { placeId: 'quan', arrive: at(18), stay: 1 },
    ]
    expect(missingMeals(keo({ stops }), spots)).toEqual([])
  })
  test('đi vài tiếng buổi chiều thì không nhắc', () => {
    expect(missingMeals(keo({ start: at(14), end: at(17.5) }), spots)).toEqual([])
  })
  test('hai ngày thì ghi rõ ngày nào', () => {
    const stops = [{ placeId: 'quan', arrive: at(12), stay: 1, day: 1 as const }]
    expect(missingMeals(keo({ kind: 'overnight', stops, end: at(17, 27) }), spots)).toEqual([
      'bữa tối ngày 1',
      'bữa trưa ngày 2',
    ])
  })
})

describe('đồ nên mang', () => {
  test('mưa thì áo mưa đứng đầu, nắng gắt thì kem chống nắng', () => {
    expect(packing(keo({}), spots, sky(70, 3))[0]).toContain('Áo mưa')
    expect(packing(keo({}), spots, sky(0, 11))[0]).toContain('Kem chống nắng')
    expect(packing(keo({}), spots, sky(0, 3)).join()).not.toMatch(/Áo mưa|Kem/)
  })
  test('leo núi, tắm biển, ngủ lại đều có đồ riêng', () => {
    const stops = [
      { placeId: 'nui', arrive: at(8), stay: 3 },
      { placeId: 'bien', arrive: at(15), stay: 1 },
    ]
    const list = packing(keo({ kind: 'overnight', stops }), spots, sky(0, 3)).join()
    expect(list).toMatch(/Giày bám tốt/)
    expect(list).toMatch(/Đồ bơi/)
    expect(list).toMatch(/Căn cước/)
  })
})

test('"thử thách" không phải là thác nước nên không nhắc đồ bơi', () => {
  const hill = new Map([['nui', makePlace('nui', { tags: ['leo núi', 'thử thách'] })]])
  const stops = [{ placeId: 'nui', arrive: at(8), stay: 3 }]
  expect(packing(keo({ stops }), hill, sky(0, 3)).join()).not.toMatch(/Đồ bơi/)
})

test('tách chặng theo ngày', () => {
  const s = (day: 1 | 2) => ({ placeId: 'cafe', arrive: at(9), stay: 1, day })
  expect(byDay([s(1), s(1), s(2)]).map((d) => [d.day, d.stops.length])).toEqual([
    [1, 2],
    [2, 1],
  ])
})

test('kèo sắp tới là kèo gần nhất chưa xong, bỏ qua kèo đã qua', () => {
  const plan = (k: Keo) => ({ keo: k, savedAt: 0, status: 'planned' as const })
  const past = keo({ id: 'past', start: at(8, 20), end: at(12, 20) })
  const soon = keo({ id: 'soon' })
  const later = keo({ id: 'later', start: at(8, 27), end: at(12, 27) })
  expect(upcoming([plan(later), plan(past), plan(soon)], at(7)).map((k) => k.id)).toEqual(['soon', 'later'])
  expect(upcoming([plan(past)], at(7))).toEqual([])
})

test('khoảng trống giữa hai chặng đã trừ giờ chạy xe', () => {
  const stops = [
    { placeId: 'cafe', arrive: at(9), stay: 1 },
    { placeId: 'quan', arrive: at(12), stay: 1 },
  ]
  const [first, second] = stops
  if (!first || !second) throw new Error('thiếu chặng')
  expect(freeBefore(stops, first, spots)).toBe(0)
  expect(freeBefore(stops, second, spots)).toBeCloseTo(2, 1)
})
