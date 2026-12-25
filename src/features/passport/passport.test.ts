import { describe, expect, test } from 'vitest'
import { at, makeVisit } from '../../engine/testkit'
import { DAY, weekStart } from '../../lib/time'
import type { Cat, Visit } from '../../types'
import { BADGES, isEarned, newBadges } from './badges'
import { CHALLENGES, challengeOf, isWeekDone } from './challenge'
import { LEVELS, levelOf, totalPoints } from './level'

const spot = (over: Partial<Visit['place']>): Visit['place'] => ({ ...makeVisit('x').place, ...over })
const badge = (id: string) => {
  const b = BADGES.find((x) => x.id === id)
  if (!b) throw new Error(id)
  return b
}

describe('điểm và cấp độ', () => {
  test('chỗ mới hơn chỗ quen, đi xa được thêm, không phụ thuộc thứ tự lưu', () => {
    const a = makeVisit('a', { at: 1 })
    const again = makeVisit('a', { at: 2 })
    const far = makeVisit('b', { at: 3, place: spot({ region: 'far', dest: 'da-lat' }), note: 'lạnh', hasPhoto: true })
    expect(totalPoints([a], 0)).toBe(10)
    expect(totalPoints([again, a], 0)).toBe(15)
    expect(totalPoints([a, far], 1)).toBe(10 + 30 + 4 + 20)
  })
  test('lên cấp đúng mốc, cấp cuối không còn mốc nữa', () => {
    expect(levelOf(0)).toMatchObject({ rank: 1, left: 50, progress: 0 })
    expect(levelOf(49).rank).toBe(1)
    expect(levelOf(50).rank).toBe(2)
    expect(levelOf(100).progress).toBeCloseTo(0.5)
    expect(levelOf(99_999)).toMatchObject({ rank: LEVELS.length, left: null, progress: 1 })
  })
})

describe('huy hiệu', () => {
  test('16 cái, mã không trùng, lúc đầu chưa có cái nào', () => {
    expect(BADGES).toHaveLength(16)
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(16)
    expect(BADGES.filter((b) => isEarned(b, []))).toEqual([])
  })
  test('dấu đầu tiên mở Khai trương', () => {
    expect(newBadges([], [makeVisit('a')]).map((b) => b.id)).toEqual(['khai-truong'])
  })
  test('ăn đi ăn lại một quán không thành sành ăn', () => {
    const same = Array.from({ length: 12 }, (_, i) => makeVisit('pho', { at: i, place: spot({ cat: 'food' }) }))
    expect(badge('sanh-an').count(same)).toBe(1)
    expect(badge('khach-quen').count(same)).toBe(12)
  })
  test('cú đêm tính cả sau nửa đêm, đón nắng thì không', () => {
    const night = [at(21), at(23.5), at(2)].map((t, i) => makeVisit(`n${i}`, { at: t }))
    expect(isEarned(badge('cu-dem'), night)).toBe(true)
    expect(badge('don-nang').count(night)).toBe(0)
  })
  test('phượt thủ đếm vùng, không đếm chỗ', () => {
    const trip = ['a', 'b', 'c'].map((id) => makeVisit(id, { place: spot({ region: 'near', dest: 'vung-tau' }) }))
    expect(badge('phuot-thu').count(trip)).toBe(1)
  })
  test('hai ngày một cuối tuần chỉ tính một', () => {
    expect(badge('cuoi-tuan').count([makeVisit('a', { at: at(9, 26) }), makeVisit('b', { at: at(9, 27) })])).toBe(1)
  })
})

describe('thử thách tuần', () => {
  const now = at(10)
  test('20 mẫu, 20 tuần liền không trùng, trong tuần không đổi', () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(20)
    const got = Array.from({ length: 20 }, (_, i) => challengeOf(now + i * 7 * DAY).id)
    expect(new Set(got).size).toBe(20)
    expect(challengeOf(weekStart(now)).id).toBe(challengeOf(weekStart(now) + 7 * DAY - 1).id)
  })
  test('chưa đi đâu thì chưa cái nào xong', () => {
    for (const c of CHALLENGES) expect(c.done([], [])).toBe(false)
  })
  test('mẫu nào cũng làm được', () => {
    const cats: Cat[] = ['cafe', 'food', 'nature', 'activity', 'culture', 'fun']
    const week = [
      ...cats.map((cat, i) => makeVisit(cat, { at: at(6 + i * 3), rating: 5, place: spot({ cat }) })),
      makeVisit('xa', { at: at(17, 23), km: 40, hasPhoto: true, note: 'Đường đẹp, nên đi lại vào mùa khô.' }),
      makeVisit('quen', { at: at(20) }),
    ]
    const before = [makeVisit('quen', { at: at(20, 1), place: spot({ area: 'Quận 9' }) })]
    expect(CHALLENGES.filter((c) => !c.done(week, before)).map((c) => c.id)).toEqual([])
  })
  test('chỉ tính dấu trong tuần', () => {
    const c = challengeOf(now)
    const old = CHALLENGES.map((_, i) => makeVisit(`o${i}`, { at: now - 14 * DAY }))
    expect(isWeekDone(old, now)).toBe(false)
    expect(c.text.length).toBeGreaterThan(10)
  })
})
