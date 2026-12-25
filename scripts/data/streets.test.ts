import { expect, test } from 'vitest'
import { type House, parseHouses, placeOnStreet } from './streets.ts'

const h = (num: number, lat: number): House => ({ num, lat, lng: 106.7, street: 'tran phu' })

test('nằm giữa hai số nhà cùng bên', () => {
  const m = placeOnStreet(226, [h(220, 10.76), h(230, 10.761), h(225, 10.79), h(227, 10.79)])
  expect(m?.lat).toBeCloseTo(10.7606)
  expect(m?.label).toBe('giữa số 220 và 230')
})
test('hai bên cách nhau quá xa thì không nhận', () => {
  expect(placeOnStreet(226, [h(100, 10.75), h(400, 10.77)])).toBeNull()
})
test('một số nhà vẽ hai nơi thì lấy cặp gần nhau', () => {
  const m = placeOnStreet(112, [h(86, 10.79), h(86, 10.76), h(136, 10.762)])
  expect(m?.lat).toBeCloseTo(10.761, 3)
})
test('chỉ có một phía thì số phải gần', () => {
  expect(placeOnStreet(226, [h(240, 10.76)])?.label).toBe('gần số 240')
  expect(placeOnStreet(226, [h(300, 10.76)])).toBeNull()
  expect(placeOnStreet(226, [])).toBeNull()
})
test('đọc số nhà có chữ, số ghép và tên đường có tiền tố', () => {
  const tags = (n: string) => ({ 'addr:housenumber': n, 'addr:street': 'Đường Trần Phú' })
  expect(
    parseHouses([
      { lat: 10, lon: 106, tags: tags('237A') },
      { center: { lat: 10, lon: 106 }, tags: tags('348-350') },
      { tags: tags('5') },
    ]).map((x) => [x.num, x.street]),
  ).toEqual([
    [237, 'tran phu'],
    [348, 'tran phu'],
  ])
})
