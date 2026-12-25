import { describe, expect, test } from 'vitest'
import { isOpenDuring, slotOf } from './time'

const at = (h: number, m = 0) => new Date(2026, 11, 26, h, m).getTime()

test('test chạy theo giờ Việt Nam ở mọi máy', () => {
  expect(new Date(at(8)).toISOString()).toBe('2026-12-26T01:00:00.000Z')
})

describe('slotOf', () => {
  test.each([
    [4, 59, 'khuya'],
    [5, 0, 'sang-som'],
    [8, 0, 'sang'],
    [11, 0, 'trua'],
    [14, 0, 'chieu'],
    [17, 0, 'hoang-hon'],
    [18, 30, 'toi'],
    [22, 0, 'khuya'],
  ] as const)('%i:%i là %s', (h, m, slot) => {
    expect(slotOf(at(h, m))).toBe(slot)
  })
})

describe('isOpenDuring', () => {
  test('mở cả ngày thì lúc nào cũng vào được', () => {
    expect(isOpenDuring([0, 24], at(3), 2)).toBe(true)
  })
  test('tới trước giờ mở hoặc sát giờ đóng thì không vào được', () => {
    expect(isOpenDuring([8, 17], at(7), 1)).toBe(false)
    expect(isOpenDuring([8, 17], at(16, 30), 1)).toBe(false)
    expect(isOpenDuring([8, 17], at(15), 1.5)).toBe(true)
  })
  test('mở qua đêm: vào được cả trước và sau nửa đêm, không vào được buổi trưa', () => {
    expect(isOpenDuring([18, 2], at(23), 1)).toBe(true)
    expect(isOpenDuring([18, 2], at(0, 30), 1)).toBe(true)
    expect(isOpenDuring([18, 2], at(1, 45), 1)).toBe(false)
    expect(isOpenDuring([18, 2], at(12), 1)).toBe(false)
  })
})
