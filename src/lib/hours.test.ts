import { describe, expect, test } from 'vitest'
import type { Place } from '../types'
import { clipStay, hoursFor, isOpenAt } from './hours'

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
