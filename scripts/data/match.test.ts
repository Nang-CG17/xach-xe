import { describe, expect, test } from 'vitest'
import { bestMatch, type Hit, nameScore, parseAddress } from './match.ts'

const hit = (over: Partial<Hit>): Hit => ({ lat: 1, lng: 2, name: null, house: null, street: null, ...over })

describe('parseAddress', () => {
  test('số nhà thường, có chữ, có hẻm', () => {
    expect(parseAddress('97A Phó Đức Chính, Quận 1')).toEqual({ house: '97a', num: 97, street: 'pho duc chinh' })
    expect(parseAddress('15B/8 Lê Thánh Tôn, Quận 1')).toEqual({ house: '15b', num: 15, street: 'le thanh ton' })
    expect(parseAddress('Số 2 Nguyễn Bỉnh Khiêm')).toEqual({ house: '2', num: 2, street: 'nguyen binh khiem' })
    expect(parseAddress('26-28 đường Hàm Nghi, Quận 1')?.num).toBe(26)
  })
  test('bỏ qua tầng và tên toà nhà đứng trước', () => {
    expect(parseAddress('Lầu 2, 9 Thái Văn Lung, Quận 1')).toMatchObject({ num: 9, street: 'thai van lung' })
    expect(parseAddress('Tầng 5, khách sạn Rex, 141 Nguyễn Huệ, Quận 1')).toMatchObject({ num: 141 })
    expect(parseAddress('Đường Vũ Tùng (cạnh 1 Vũ Tùng), Bình Thạnh')).toBeNull()
  })
  test('không có số nhà thì null', () => {
    expect(parseAddress('Đường Nguyễn Văn Bình, Quận 1')).toBeNull()
    expect(parseAddress(null)).toBeNull()
  })
})

test('nameScore bỏ qua dấu và từ chung', () => {
  expect(nameScore('Bảo tàng Mỹ thuật TP.HCM', 'Bảo tàng Mỹ thuật Thành phố Hồ Chí Minh')).toBe(1)
  expect(nameScore('Công viên Tao Đàn', 'Công viên Gia Định')).toBeLessThan(0.75)
})

describe('bestMatch', () => {
  const place = { name: 'Bảo tàng Mỹ thuật TP.HCM', address: '97A Phó Đức Chính, Quận 1' }
  test('trùng số nhà thắng trùng tên', () => {
    const m = bestMatch(place, [
      hit({ name: 'Bảo tàng Mỹ thuật', lat: 5 }),
      hit({ house: '97A', street: 'Đường Phó Đức Chính', lat: 9 }),
    ])
    expect(m).toMatchObject({ by: 'house', lat: 9 })
  })
  test('số nhà kế bên được nhận, số xa thì không', () => {
    const p = { name: 'Quán X', address: '100 Lê Lợi' }
    expect(bestMatch(p, [hit({ house: '108', street: 'Lê Lợi' })])?.by).toBe('near')
    expect(bestMatch(p, [hit({ house: '180', street: 'Lê Lợi' })])).toBeNull()
  })
  test('khác tên, khác đường thì không nhận', () => {
    expect(bestMatch(place, [hit({ name: 'Bảo tàng Lịch sử' }), hit({ house: '97A', street: 'Lê Lợi' })])).toBeNull()
  })
})
