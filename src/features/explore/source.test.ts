import { expect, test } from 'vitest'
import { makePlace } from '../../engine/testkit'
import { monthsText, sourceText } from './source'

test('gộp tháng liền nhau, kể cả vắt qua năm mới', () => {
  expect(monthsText([11, 12, 1, 2])).toBe('tháng 11 đến tháng 2')
  expect(monthsText([3, 7, 8])).toBe('tháng 3, tháng 7 đến tháng 8')
  expect(monthsText([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBe('quanh năm')
})

test('nguồn nói rõ bài viết khi nào, kiểm tra lại khi nào', () => {
  expect(sourceText(makePlace('a', { srcDate: '2026-04', checkedAt: '2026-12-26' }), null)).toBe(
    'Thông tin theo bài viết 04/2026, mình kiểm tra lại ngày 26/12/2026. Giá và giờ có thể đã đổi.',
  )
  expect(sourceText(makePlace('a', { srcDate: null, checkedAt: null }), null)).not.toMatch(/null|undefined/)
  expect(sourceText(makePlace('a', { custom: true }), null)).toContain('tự thêm')
})
