import { describe, expect, test } from 'vitest'
import type { Place } from '../types'
import { breakOf, clipStay, hoursFor, isOpenAt, openState } from './hours'

// 26/12/2026 là thứ 7.
const at = (h: number, m = 0, day = 26) => new Date(2026, 11, day, h, m).getTime()
type P = Pick<Place, 'open' | 'cat' | 'best' | 'closedDays'>
const place = (over: Partial<P> = {}): P => ({
  open: [8, 17],
  cat: 'culture',
  best: ['sang'],
  closedDays: null,
  ...over,
})

describe('isOpenAt', () => {
  test('mở cả ngày thì lúc nào cũng vào được', () => {
    expect(isOpenAt(place({ open: [0, 24] }), at(3), 2)).toBe(true)
  })
  test('tới trước giờ mở hoặc sát giờ đóng thì không vào được', () => {
    expect(isOpenAt(place(), at(7), 1)).toBe(false)
    expect(isOpenAt(place(), at(16, 30), 1)).toBe(false)
    expect(isOpenAt(place(), at(15), 1.5)).toBe(true)
  })
  test('mở qua đêm: vào được cả trước và sau nửa đêm, không vào được buổi trưa', () => {
    const bar = place({ open: [18, 2] })
    expect(isOpenAt(bar, at(23), 1)).toBe(true)
    expect(isOpenAt(bar, at(0, 30), 1)).toBe(true)
    expect(isOpenAt(bar, at(1, 45), 1)).toBe(false)
    expect(isOpenAt(bar, at(12), 1)).toBe(false)
  })
  test('ngày nghỉ trong tuần', () => {
    const museum = place({ closedDays: [1] })
    expect(isOpenAt(museum, at(9, 0, 28), 1)).toBe(false)
    expect(isOpenAt(museum, at(9, 0, 29), 1)).toBe(true)
  })
  test('quán nghỉ thứ 2: rạng sáng thứ 3 vẫn là ca của thứ 2, rạng sáng thứ 2 là ca của chủ nhật', () => {
    const bar = place({ open: [18, 2], closedDays: [1] })
    expect(isOpenAt(bar, at(0, 30, 29), 1)).toBe(false)
    expect(isOpenAt(bar, at(0, 30, 28), 1)).toBe(true)
  })
})

describe('không rõ giờ mở cửa', () => {
  test('bảo tàng không được coi là mở buổi tối', () => {
    const p = place({ open: null })
    expect(hoursFor(p)).toEqual({ open: [8, 17], sure: false })
    expect(isOpenAt(p, at(20), 1)).toBe(false)
  })
  test('quán ăn lấy theo bữa, nơi ngắm hoàng hôn mở tới hết hoàng hôn', () => {
    expect(hoursFor(place({ open: null, cat: 'food', best: ['sang-som', 'sang'] })).open).toEqual([5, 11])
    expect(hoursFor(place({ open: null, cat: 'nature', best: ['hoang-hon'] })).open).toEqual([5.5, 18.5])
  })
})

test('clipStay không cho ở quá giờ đóng cửa', () => {
  expect(clipStay(place(), at(16), 2)).toBe(1)
  expect(clipStay(place(), at(9), 2)).toBe(2)
  expect(clipStay(place({ open: [18, 2] }), at(1), 2)).toBe(1)
  expect(clipStay(place({ open: [18, 2] }), at(23), 2)).toBe(2)
})

describe('openState', () => {
  const p = place({ open: [8, 22], closedDays: [1] })
  // 26/12/2026 là thứ bảy, 28/12 là thứ hai.
  test('đang mở, sắp đóng, đã đóng', () => {
    expect(openState(p, at(10))).toEqual({ state: 'open', at: 22 })
    expect(openState(p, at(21, 30))).toEqual({ state: 'closing', at: 22 })
    expect(openState(p, at(23))).toEqual({ state: 'closed', at: 8 })
    expect(openState(p, at(7))).toEqual({ state: 'closed', at: 8 })
  })
  test('ngày nghỉ và chỗ chưa rõ giờ', () => {
    expect(openState(p, at(10, 0, 28))).toEqual({ state: 'day-off' })
    expect(openState(place({ open: null }), at(10))).toEqual({ state: 'unknown' })
    expect(openState(place({ open: [0, 24] }), at(3))).toEqual({ state: 'all-day' })
  })
  test('quán mở qua đêm: 1 giờ sáng thứ ba vẫn là ca thứ hai', () => {
    const bar = place({ open: [18, 2], closedDays: [1] })
    expect(openState(bar, at(1, 0, 27))).toEqual({ state: 'open', at: 2 })
    expect(openState(bar, at(1, 0, 29))).toEqual({ state: 'day-off' })
    expect(openState(bar, at(12, 0, 27))).toEqual({ state: 'closed', at: 18 })
  })
})

describe('nghỉ giữa ngày', () => {
  const p = {
    cat: 'culture',
    best: [],
    open: [7.5, 16.5],
    hours: 'T3–CN 07:30-11:30, 13:30-16:30',
  } satisfies Parameters<typeof breakOf>[0]
  const day = (h: number) => new Date(2026, 11, 26, 0, h * 60).getTime()
  test('đọc được giờ nghỉ, và không nhầm với giờ cuối tuần', () => {
    expect(breakOf(p)).toEqual([11.5, 13.5])
    expect(breakOf({ ...p, open: [15, 24], hours: '15:00-24:00, thứ 6-7 tới 01:00' })).toBeNull()
    expect(breakOf({ ...p, open: [17, 23], hours: '17:00-23:00, đêm nhạc khoảng 20:30-22:00' })).toBeNull()
  })
  test('tới giữa trưa là đang đóng, tới gần trưa thì phải về trước giờ nghỉ', () => {
    expect(isOpenAt(p, day(12), 1)).toBe(false)
    expect(isOpenAt(p, day(11.25), 1)).toBe(false)
    expect(isOpenAt(p, day(13.5), 1)).toBe(true)
    expect(clipStay(p, day(10), 3)).toBe(1.5)
    expect(openState(p, day(12))).toEqual({ state: 'closed', at: 13.5 })
    expect(openState(p, day(9))).toEqual({ state: 'open', at: 11.5 })
    expect(openState(p, day(14))).toEqual({ state: 'open', at: 16.5 })
  })
})
