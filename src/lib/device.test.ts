import { expect, test } from 'vitest'
import { isPhone } from './device'

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15'

test('nhận ra điện thoại và iPad, không nhầm máy tính có màn cảm ứng', () => {
  expect(isPhone({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', maxTouchPoints: 5 })).toBe(true)
  expect(isPhone({ userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 9)', maxTouchPoints: 5 })).toBe(true)
  expect(isPhone({ userAgent: mac, maxTouchPoints: 5 })).toBe(true)
  expect(isPhone({ userAgent: mac, maxTouchPoints: 0 })).toBe(false)
  expect(isPhone({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 10 })).toBe(false)
})
