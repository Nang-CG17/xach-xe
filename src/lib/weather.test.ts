import { expect, describe as group, test } from 'vitest'
import { at, HOME, makeWeather } from '../engine/testkit'
import { HOUR } from './time'
import { briefAt, dedupePoints, describe, skyOf } from './weather'

const brief = { rainP: 0, rainMm: 0, tempMin: 26, tempMax: 31, uvMax: 5, code: 1 }

group('gộp điểm', () => {
  test('làm tròn 0,1 độ nên vị trí nhà không lộ ra', () => {
    expect(dedupePoints([HOME, { lat: 10.7801, lng: 106.7102 }])).toEqual([{ lat: 10.8, lng: 106.7 }])
  })
})

group('briefAt', () => {
  const data = makeWeather([HOME], at(9), { rainP: 10 })
  const first = data.points[0]
  if (!first) throw new Error('thiếu điểm')
  first.rainP[15] = 80
  first.temp[15] = 24

  test('lấy đúng khung giờ, tính cả giờ đang dở', () => {
    expect(briefAt(data, HOME, at(15.5), at(17))).toMatchObject({ rainP: 80, tempMin: 24, tempMax: 31 })
    expect(briefAt(data, HOME, at(16), at(18))).toMatchObject({ rainP: 10, tempMin: 31 })
    expect(briefAt(data, HOME, at(13), at(15))).toMatchObject({ rainP: 10 })
  })
  test('ngoài tầm dự báo, quá xa hoặc không có dữ liệu thì null', () => {
    expect(briefAt(null, HOME, at(9), at(10))).toBeNull()
    expect(briefAt(data, HOME, at(9, 30), at(12, 30))).toBeNull()
    expect(briefAt(data, { lat: 12.2, lng: 109.1 }, at(9), at(10))).toBeNull()
  })
  test('chỉ phủ được một phần nhỏ thì cũng null', () => {
    const end = data.points[0]?.time.at(-1) ?? 0
    expect(briefAt(data, HOME, end, end + 10 * HOUR)).toBeNull()
  })
})

test('câu mô tả đúng giọng chữ', () => {
  expect(describe(brief)).toBe('26 đến 31°, khô ráo')
  expect(describe({ ...brief, rainP: 60, tempMin: 31 })).toBe('31°, mưa 60%')
})

test('trạng thái trời', () => {
  expect(skyOf(brief)).toBe('clear')
  expect(skyOf({ ...brief, rainP: 55 })).toBe('rain')
  expect(skyOf({ ...brief, code: 95 })).toBe('storm')
  expect(skyOf({ ...brief, code: 3 })).toBe('cloud')
})
