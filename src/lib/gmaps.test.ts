import { expect, test } from 'vitest'
import { directionsUrl, placeQuery } from './gmaps'

const p = (name: string, address: string | null, region: 'hcm' | 'near' = 'hcm') => ({
  name,
  address,
  area: 'Quận 1',
  region,
})

test('tìm theo tên và địa chỉ, bỏ chú thích và lời tả đường', () => {
  const far = { name: 'Khu Gáo Giồng', region: 'far' as const, area: 'Cao Lãnh' }
  const address = 'Ấp 6, xã Gáo Giồng cũ (nay là xã Phong Mỹ), cách trung tâm khoảng 17 km'
  expect(placeQuery({ ...far, address })).toBe('Khu Gáo Giồng, Ấp 6, xã Gáo Giồng, Cao Lãnh')
  expect(placeQuery(p('Đạp xe công cộng', null))).toBe('Đạp xe công cộng, Quận 1, TP.HCM')
  expect(placeQuery(p('Quán A', '9 Thái Văn Lung, Quận 1'))).toBe('Quán A, 9 Thái Văn Lung, Quận 1, TP.HCM')
})

test('chỉ đường xe máy, đi qua các chỗ theo thứ tự, không có toạ độ', () => {
  const url = new URL(directionsUrl([p('A', '1 X'), p('B & C', '2 Y'), p('D', '3 Z')], true) ?? '')
  expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    api: '1',
    destination: 'D, 3 Z, Quận 1, TP.HCM',
    waypoints: 'A, 1 X, Quận 1, TP.HCM|B & C, 2 Y, Quận 1, TP.HCM',
    travelmode: 'two-wheeler',
  })
})

test('quá 4 chỗ thì chỉ lấy 4 chỗ đầu, không có chỗ nào thì không có link', () => {
  const url = new URL(
    directionsUrl(
      ['A', 'B', 'C', 'D', 'E'].map((n) => p(n, 'x')),
      true,
    ) ?? '',
  )
  expect(url.searchParams.get('destination')).toBe('D, x, Quận 1, TP.HCM')
  expect(directionsUrl([], true)).toBeNull()
})

test('máy tính không có đường xe máy thì lấy đường ô tô né cao tốc', () => {
  const url = new URL(directionsUrl([p('A', '1 X')], false) ?? '')
  expect(url.searchParams.get('travelmode')).toBe('driving')
  expect(url.searchParams.get('avoid')).toBe('highways,tolls')
})
