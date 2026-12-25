import { describe, expect, test } from 'vitest'
import { HOUR, hourOf } from '../lib/time'
import type { Place } from '../types'
import { suggest } from './index'
import { overBudget } from './score'
import { at, HOME, makeAsk, makeCtx, makeDest, makePlace } from './testkit'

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
  test('tới trễ quá thì bỏ, không cắt ngắn', () => {
    const k = trip([beach, hike], 'day', 10)
    expect(k?.stops.map((s) => s.placeId)).toEqual(['bien'])
  })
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
