import { expect, test } from 'vitest'
import { homeFromPosition } from './locate'

test('đặt tên theo khu gần nhất và làm tròn vị trí', () => {
  expect(homeFromPosition({ lat: 10.784312, lng: 106.684498 })).toEqual({
    label: 'Gần Quận 3',
    lat: 10.784,
    lng: 106.684,
  })
})

test('đang ở Hà Nội thì không nhận', () => {
  expect(homeFromPosition({ lat: 21.03, lng: 105.85 })).toBeNull()
})
