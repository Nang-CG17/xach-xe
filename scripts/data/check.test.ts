import { describe, expect, test } from 'vitest'
import type { Destination, Place, PlaceEvent } from '../../src/types.ts'
import type { Boundaries } from './areas.ts'
import { checkCatalog } from './check.ts'

// Một ô vuông quanh trung tâm, đặt tên "Quận 1".
const boundaries: Boundaries = {
  'quan 1': [
    [
      [
        [106.69, 10.76],
        [106.71, 10.76],
        [106.71, 10.79],
        [106.69, 10.79],
        [106.69, 10.76],
      ],
    ],
  ],
}

const good: Place = {
  id: 'quan-x',
  name: 'Quán X',
  cat: 'cafe',
  tags: ['a'],
  area: 'Quận 1',
  region: 'hcm',
  dest: null,
  address: null,
  lat: 10.775,
  lng: 106.7,
  desc: 'Một quán cà phê lâu năm giữa trung tâm.',
  hours: null,
  open: null,
  best: ['sang'],
  dur: 1,
  cost: null,
  indoor: true,
  vibes: ['chill'],
  who: ['doi'],
  months: null,
  tips: null,
  src: 'https://example.com/x',
  closedDays: null,
  geo: 'approx',
  srcDate: '2026-05',
  checkedAt: '2026-12-26',
  closed: null,
}

const run = (over: Partial<Place>, strict = true) =>
  checkCatalog({ places: [{ ...good, ...over }], destinations: [], events: [] }, boundaries, { strict })

describe('checkCatalog', () => {
  test('chỗ đúng thì không có lỗi', () => {
    expect(run({})).toEqual([])
  })

  test('toạ độ ngoài quận bị bắt, sát ranh giới thì cho qua', () => {
    expect(run({ lng: 106.75 })).toEqual([expect.stringContaining('ngoài Quận 1')])
    expect(run({ lng: 106.711 })).toEqual([])
  })

  test('khu vực lạ không được lọt qua im lặng', () => {
    expect(run({ area: 'Quận 99' })).toEqual([expect.stringContaining('không có ranh giới')])
  })

  test('giờ qua đêm và giờ lẻ hợp lệ, có open mà thiếu hours thì không', () => {
    expect(run({ hours: '18:00-02:00', open: [18, 2] })).toEqual([])
    expect(run({ open: [8, 17.5] })).toEqual(['quan-x: có open mà không có hours'])
  })

  test('quán chỉ có nguồn cũ: chặn khi strict, cho qua khi không', () => {
    expect(run({ srcDate: '2023-01' })).toEqual([expect.stringContaining('thiếu nguồn từ 2025')])
    expect(run({ srcDate: '2023-01' }, false)).toEqual([])
    expect(run({ srcDate: null, closed: '2026-12-26' })).toEqual([])
  })

  test('không lộ null hay số điện thoại trong chữ', () => {
    expect(run({ tips: 'Gọi 0901 234 567 đặt bàn' })).toEqual([expect.stringContaining('số điện thoại')])
    expect(run({ tips: 'Hotline 1900 636 808' })).toEqual([expect.stringContaining('số điện thoại')])
    expect(run({ tips: 'Giá null nghìn' })).toEqual([expect.stringContaining('null')])
  })

  test('vùng thiếu chỗ ăn hoặc quá ít chỗ thì báo', () => {
    const d: Destination = {
      id: 'vung',
      name: 'Vùng',
      region: 'near',
      lat: 10.77,
      lng: 106.7,
      km: 10,
      rideH: 1,
      desc: '',
      months: null,
      motoNote: 'Đi đường 1.',
      stayNote: null,
      access: 'moto',
      motoSrc: [],
      checkedAt: null,
    }
    const out = checkCatalog({ places: [], destinations: [d], events: [] }, boundaries, { strict: true })
    expect(out).toHaveLength(3)
    // Vùng đã khai trong KNOWN_GAPS chỉ được bỏ qua đúng mục đã khai.
    const known = checkCatalog({ places: [], destinations: [{ ...d, id: 'ta-dung' }], events: [] }, boundaries, {
      strict: true,
    })
    expect(known.some((x) => x.includes('chỉ có 0 chỗ'))).toBe(false)
    expect(known.some((x) => x.includes('không có chỗ ăn'))).toBe(true)
  })

  test('vùng đã bù đủ mà còn khai thiếu thì nhắc xoá', () => {
    const places = ['a', 'b', 'c', 'd'].map((id) => ({ ...good, id, dest: 'ta-dung', cat: 'food' as const }))
    const d = {
      id: 'ta-dung',
      name: 'Tà Đùng',
      region: 'far' as const,
      lat: good.lat,
      lng: good.lng,
      km: 280,
      rideH: 7,
    }
    const rest = { desc: 'Hồ.', months: null, motoNote: 'Chưa xác nhận.', stayNote: 'Có.', access: 'moto' as const }
    const dest = { ...d, ...rest, motoSrc: [], checkedAt: null }
    const out = checkCatalog({ places, destinations: [dest], events: [] }, boundaries, { strict: true })
    expect(out.some((x) => x.includes('KNOWN_GAPS'))).toBe(true)
  })

  test('sự kiện có ngày cuối trước ngày đầu thì báo', () => {
    const e: PlaceEvent = { ...good, id: 'le-hoi', start: '2027-02-10', end: '2027-02-01', placeId: null, sure: true }
    const out = checkCatalog({ places: [], destinations: [], events: [e] }, boundaries, { strict: true })
    expect(out).toEqual(['le-hoi: ngày cuối trước ngày đầu'])
  })
})
