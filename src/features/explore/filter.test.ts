import { describe, expect, test } from 'vitest'
import { at, HOME, makePlace } from '../../engine/testkit'
import type { PlaceEvent } from '../../types'
import { countFilters, explore, type Filter, NO_FILTER } from './filter'

const far = { lat: HOME.lat + 0.2, lng: HOME.lng }
const event = (id: string, start: string, end: string): PlaceEvent => {
  const { best: _b, months: _m, closedDays: _c, geo: _g, srcDate: _s, closed: _x, ...rest } = makePlace(id)
  return { ...rest, start, end, placeId: null, sure: true }
}
const spots = [
  makePlace('xa', { ...far, area: 'Củ Chi', cat: 'nature', indoor: false, open: [6, 18] }),
  makePlace('gan', { open: [8, 22] }),
  makePlace('khong-ro-gio', { open: null, hours: null }),
  makePlace('vung-tau', { region: 'near', dest: 'vung-tau', area: 'Vũng Tàu', lat: 10.35, lng: 107.08 }),
  makePlace('dong-cua', { closed: '2026-12-01' }),
  makePlace('rieng', { custom: true, indoor: 'mixed' }),
  event('hoi-cho', '2026-12-20', '2027-01-02'),
  event('sap-toi', '2027-01-10', '2027-01-12'),
  event('da-qua', '2026-12-01', '2026-12-25'),
]
const ids = (f: Partial<Filter>, me: { wishlist?: string[]; hidden?: string[] } = {}, now = at(10)) =>
  explore(spots, { ...NO_FILTER, ...f }, { home: HOME, wishlist: [], hidden: [], ...me }, now).map((x) => x.place.id)

describe('khám phá', () => {
  test('mặc định: gần nhất đứng trước, bỏ chỗ đã đóng và sự kiện đã qua', () => {
    const got = ids({})
    expect(got).not.toContain('dong-cua')
    expect(got).not.toContain('da-qua')
    expect(got).toContain('sap-toi')
    expect(got.at(-1)).toBe('vung-tau')
    expect(got.indexOf('gan')).toBeLessThan(got.indexOf('xa'))
  })
  test('chỗ đã ẩn chỉ thấy trong mục đã ẩn', () => {
    expect(ids({}, { hidden: ['gan'] })).not.toContain('gan')
    expect(ids({ text: 'gan' }, { hidden: ['gan'] })).toEqual([])
    expect(ids({ mine: 'hidden' }, { hidden: ['gan'] })).toEqual(['gan'])
  })
  test('muốn đi, tự thêm', () => {
    expect(ids({ mine: 'wish' }, { wishlist: ['xa'] })).toEqual(['xa'])
    expect(ids({ mine: 'custom' })).toEqual(['rieng'])
  })
  test('đang mở cửa: theo giờ này, không tính chỗ chưa rõ giờ và sự kiện chưa tới ngày', () => {
    expect(ids({ openNow: true })).toEqual(expect.arrayContaining(['gan', 'xa', 'hoi-cho']))
    expect(ids({ openNow: true })).not.toContain('khong-ro-gio')
    expect(ids({ openNow: true })).not.toContain('sap-toi')
    expect(ids({ openNow: true }, {}, at(20))).not.toContain('xa')
  })
  test('loại, khu vực, tầm xa, trong nhà', () => {
    expect(ids({ cats: ['nature'] })).toEqual(['xa'])
    expect(ids({ area: 'Củ Chi' })).toEqual(['xa'])
    expect(ids({ area: 'd:vung-tau' })).toEqual(['vung-tau'])
    expect(ids({ range: 'near' })).toEqual(['vung-tau'])
    expect(ids({ range: '5' })).not.toContain('xa')
    expect(ids({ indoor: 'out' }).sort()).toEqual(['rieng', 'xa'])
    expect(ids({ indoor: 'in' })).not.toContain('xa')
  })
  test('đếm số điều kiện đang bật', () => {
    expect(countFilters(NO_FILTER)).toBe(0)
    expect(countFilters({ ...NO_FILTER, text: 'a', cats: ['cafe', 'food'], openNow: true })).toBe(3)
  })
})
