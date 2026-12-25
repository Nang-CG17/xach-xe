import { expect, test } from 'vitest'
import { haversine, mulberry32, rideMinutes, roadKm } from './geo'

const quan1 = { lat: 10.7769, lng: 106.7009 }
const vungTau = { lat: 10.346, lng: 107.084 }

test('khoảng cách chim bay Quận 1 tới Vũng Tàu khoảng 63 km', () => {
  expect(haversine(quan1, vungTau)).toBeGreaterThan(60)
  expect(haversine(quan1, vungTau)).toBeLessThan(66)
  expect(haversine(quan1, quan1)).toBe(0)
  expect(roadKm(quan1, vungTau)).toBeGreaterThan(haversine(quan1, vungTau))
})

test('giờ chạy xe: đi xa hơn thì không bao giờ mất ít thời gian hơn', () => {
  let last = 0
  for (let km = 0; km <= 120; km += 0.5) {
    const min = rideMinutes(km)
    expect(min).toBeGreaterThanOrEqual(last)
    last = min
  }
})

test('cùng hạt giống ra cùng dãy số trong khoảng 0 tới 1', () => {
  const a = mulberry32(42)
  const b = mulberry32(42)
  for (let i = 0; i < 100; i++) {
    const x = a()
    expect(x).toBe(b())
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThan(1)
  }
})
