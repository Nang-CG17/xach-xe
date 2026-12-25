import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { briefFor } from '../../engine'
import { fakeWeather } from '../../lib/fakeWeather'
import type { Ask, DataFile, Destination, Home, Place, PlaceEvent } from '../../types'
import { drawRound, headlines, isStale, REROLLS, ranOut, reasonsFor, reroll, sameAsk } from './round'

const load = <T>(name: string): T[] =>
  (JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8')) as DataFile<T>).items

const home: Home = { label: 'Quận 3', lat: 10.7843, lng: 106.6844 }
const start = new Date(2026, 11, 26, 14, 30).getTime()
const ask: Ask = { span: 'half', start, who: 'doi', moods: ['chill', 'an-uong'], budget: null, text: '' }
const places = load<Place>('places')
const dests = load<Destination>('destinations')
const weather = fakeWeather('khô', [home, ...dests], start)
const ctx = {
  places,
  dests,
  events: load<PlaceEvent>('events'),
  home,
  weather,
  visits: [],
  wishlist: [],
  hidden: [],
  now: start,
}

test('đổi được đúng 3 lần, lần nào cũng ra kèo chưa thấy', () => {
  let round = drawRound(ask, ctx)
  const all = round.keos.map((k) => k.id)
  for (let i = 0; i < REROLLS; i++) {
    round = reroll(round, ctx)
    all.push(...round.keos.map((k) => k.id))
  }
  expect(all).toHaveLength(12)
  expect(new Set(all).size).toBe(12)
  expect(round.left).toBe(0)
  expect(reroll(round, ctx)).toBe(round)
})

test('hỏi lại y như cũ thì là cùng một lượt, đổi gì đó thì là lượt mới', () => {
  expect(sameAsk(ask, { ...ask, moods: ['an-uong', 'chill'], start: start + 15 * 60_000 })).toBe(true)
  expect(sameAsk(ask, { ...ask, budget: 100 })).toBe(false)
  expect(sameAsk(ask, { ...ask, start: start + 86_400_000 })).toBe(false)
})

test('lượt quá giờ đi hơn một tiếng thì bỏ', () => {
  const round = drawRound(ask, ctx)
  expect(isStale(round, start + 59 * 60_000)).toBe(false)
  expect(isStale(round, start + 61 * 60_000)).toBe(true)
})

test('thời tiết điền sau giống hệt lúc bốc có sẵn dự báo', () => {
  for (const span of ['half', 'day', 'overnight'] as const) {
    const round = drawRound({ ...ask, span, start: new Date(2026, 11, 26, 6, 30).getTime() }, ctx)
    expect(round.keos.length).toBeGreaterThan(0)
    for (const k of round.keos) {
      const at = k.destId ? dests.find((d) => d.id === k.destId) : places.find((p) => p.id === k.id.slice(2))
      if (at) expect(briefFor(k, at, weather)).toEqual(k.weather)
    }
  }
})

test('dự báo đã đổi thì không nói lý do thời tiết cũ', () => {
  const [keo] = drawRound(ask, ctx).keos
  if (!keo?.weather) throw new Error('thiếu kèo')
  const k = {
    ...keo,
    reasons: ['Dễ mưa (85%) nhưng chỗ này có mái che', 'Gần nhà, chỉ 3 km'],
    weather: { ...keo.weather, rainP: 85 },
  }
  expect(reasonsFor(k, k.weather)).toHaveLength(2)
  expect(reasonsFor(k, { ...k.weather, rainP: 10 })).toEqual(['Gần nhà, chỉ 3 km'])
  expect(reasonsFor(k, null)).toEqual(['Gần nhà, chỉ 3 km'])
})

test('hết kèo mới thì khoá luôn chứ không trừ dần từng lượt', () => {
  const few = { ...ctx, events: [], places: places.filter((p) => p.region === 'hcm' && p.cat === 'cafe').slice(0, 2) }
  const round = drawRound(ask, few)
  const next = reroll(round, few)
  expect(next.keos).toEqual(round.keos)
  expect(next.left).toBe(0)
  expect(ranOut(next)).toBe(true)
  expect(ranOut(round)).toBe(false)
})

test('mỗi thẻ thu gọn nêu lý do khác hai thẻ kia, không lặp chuyện trời đẹp', () => {
  expect(
    headlines([
      ['Trời đẹp, mưa chỉ 5%', 'Hợp đi buổi sáng', 'Gần nhà, chỉ 3 km'],
      ['Hợp đi buổi sáng', 'Hợp kiểu yên tĩnh'],
      ['Trời đẹp, mưa chỉ 5%'],
    ]),
  ).toEqual(['Gần nhà, chỉ 3 km', 'Hợp kiểu yên tĩnh', null])
})
