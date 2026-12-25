import { expect, test } from 'vitest'
import { at, HOME, makePlace, makeVisit } from '../../engine/testkit'
import { DAY, weekKey } from '../../lib/time'
import { emptyData, readData } from '../../store/data'
import type { Keo } from '../../types'
import { CHALLENGES, challengeOf } from './challenge'
import { dateProblem, type Entry, editVisit, removeVisit, sameDay, stampAll, toConfirm } from './stamp'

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
const all = () => true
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
  expect(toConfirm({ plans, visits: [] }, keo.end - 1, all)).toEqual([])
  expect(toConfirm({ plans, visits: [] }, keo.end, all)).toEqual([keo])
  expect(toConfirm({ plans, visits: [] }, keo.end + 31 * DAY, all)).toEqual([])
  expect(toConfirm({ plans: [{ keo, savedAt: 1, status: 'skipped' }], visits: [] }, keo.end, all)).toEqual([])
})

test('kèo không còn gì để đóng dấu thì không hỏi: đã đóng riêng từng chỗ, hoặc chỗ đã bị gỡ', () => {
  const plans = [{ keo, savedAt: 1, status: 'planned' as const }]
  expect(toConfirm({ plans, visits: [makeVisit('a', { at: at(18) })] }, keo.end, all)).toEqual([])
  expect(toConfirm({ plans, visits: [] }, keo.end, () => false)).toEqual([])
})

test('một chỗ một ngày một dấu', () => {
  const visits = [makeVisit('a', { at: at(9) })]
  expect(sameDay(visits, 'a', at(21))).toBe(visits[0])
  expect(sameDay(visits, 'a', at(9) + DAY)).toBeUndefined()
  expect(sameDay(visits, 'b', at(9))).toBeUndefined()
})

test('ngày tự chọn: chưa tới hoặc quá xưa thì báo, còn lại nhận', () => {
  expect(dateProblem(now, now)).toBeNull()
  expect(dateProblem(now + 120_000, now)).toContain('chưa tới')
  expect(dateProblem(new Date(1026, 0, 1).getTime(), now)).toContain('xa quá')
  expect(challengeOf(new Date(1026, 0, 1).getTime()).text).not.toBe('')
})

test('xoá dấu làm nên thử thách thì mất điểm thử thách, tuần cũ không giải thích được thì giữ', () => {
  const week = CHALLENGES.map((_, i) => now + i * 7 * DAY).find((t) => challengeOf(t).id === 'cho-moi') ?? now
  const { patch } = stampAll({ ...emptyData(), challenges: ['2020-W01'] }, [entry('a', { at: week })], week)
  const [visit] = patch.visits
  if (!visit) throw new Error('phải có dấu')
  expect(removeVisit(patch, visit)).toEqual({ visits: [], challenges: ['2020-W01'] })
})

test('thêm ghi chú sau cũng xong được thử thách', () => {
  const week = CHALLENGES.map((_, i) => now + i * 7 * DAY).find((t) => challengeOf(t).id === 'ghi-chu') ?? now
  const visit = makeVisit('a', { at: week, note: '' })
  const next = { ...visit, note: 'Ngồi gác hai mát rượi, nước ngon' }
  expect(editVisit({ visits: [visit], challenges: [] }, next)).toEqual({ visits: [next], challenges: [weekKey(week)] })
})
