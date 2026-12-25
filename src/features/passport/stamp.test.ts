import { expect, test } from 'vitest'
import { at, HOME, makePlace, makeVisit } from '../../engine/testkit'
import { DAY, weekKey } from '../../lib/time'
import { emptyData, readData } from '../../store/data'
import type { Keo } from '../../types'
import { CHALLENGES, challengeOf } from './challenge'
import { type Entry, stampAll, toConfirm } from './stamp'

const now = at(20)
const keo: Keo = {
  id: 'c:a',
  kind: 'city',
  destId: null,
  title: 'A',
  subtitle: '',
  stops: [{ placeId: 'a', arrive: at(9), stay: 1 }],
  start: at(8),
  end: at(12),
  km: 1,
  rideMin: 5,
  cost: null,
  unpriced: 1,
  weather: null,
  reasons: [],
  score: 0,
}
const entry = (id: string, over: Partial<Entry> = {}): Entry => ({
  place: makePlace(id),
  at: at(10),
  rating: 5,
  note: ' vui ',
  hasPhoto: false,
  ...over,
})

test('đóng dấu 3 chỗ của một kèo: lên điểm, mở huy hiệu, kèo xong, rời danh sách muốn đi', () => {
  const data = {
    ...emptyData(),
    home: HOME,
    wishlist: ['a', 'khac'],
    plans: [{ keo, savedAt: 1, status: 'planned' as const }],
  }
  const { patch, gain } = stampAll(data, [entry('a'), entry('b'), entry('c')], now, keo)
  expect(patch.visits).toHaveLength(3)
  expect(new Set(patch.visits.map((v) => v.id)).size).toBe(3)
  expect(patch.visits[0]).toMatchObject({ note: 'vui', place: { name: makePlace('a').name } })
  expect(patch.wishlist).toEqual(['khac'])
  expect(patch.plans[0]?.status).toBe('done')
  expect(gain.points).toBeGreaterThanOrEqual(36)
  expect(gain.badges.map((b) => b.id)).toContain('khai-truong')
  expect(readData({ ...data, ...patch })).toEqual({ ...data, ...patch })
})

test('xong thử thách tuần thì được cộng một lần thôi', () => {
  // Tìm một tuần có thử thách "tới một chỗ mới" để chắc chắn làm được.
  const week = CHALLENGES.map((_, i) => now + i * 7 * DAY).find((t) => challengeOf(t).id === 'cho-moi') ?? now
  const first = stampAll(emptyData(), [entry('a', { at: week })], week)
  expect(first.gain.challenge).toBe(true)
  expect(first.patch.challenges).toEqual([weekKey(week)])
  const second = stampAll({ ...emptyData(), ...first.patch }, [entry('b', { at: week })], week)
  expect(second.gain.challenge).toBe(false)
  expect(second.patch.challenges).toHaveLength(1)
})

test('lên cấp thì báo cấp mới', () => {
  const visits = [1, 2, 3, 4].map((i) => makeVisit(`x${i}`, { at: at(10) - i * 30 * DAY }))
  const { gain } = stampAll({ ...emptyData(), visits }, [entry('moi')], now)
  expect(gain.level?.rank).toBe(2)
})

test('chỉ hỏi "đi chưa" sau giờ về, và thôi hỏi sau một tháng', () => {
  const plans = [{ keo, savedAt: 1, status: 'planned' as const }]
  expect(toConfirm(plans, keo.end - 1)).toEqual([])
  expect(toConfirm(plans, keo.end)).toEqual([keo])
  expect(toConfirm(plans, keo.end + 31 * DAY)).toEqual([])
  expect(toConfirm([{ keo, savedAt: 1, status: 'skipped' }], keo.end)).toEqual([])
})
