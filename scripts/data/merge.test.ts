import { describe, expect, test } from 'vitest'
import { fillFrom, mergeRaw, type RawPlace, type Rules } from './merge.ts'

const place = (id: string, over: Partial<RawPlace> = {}): RawPlace => ({
  id,
  name: id,
  cat: 'food',
  tags: ['a'],
  area: 'Quận 1',
  region: 'hcm',
  dest: null,
  address: null,
  lat: 10.77,
  lng: 106.7,
  desc: '',
  hours: null,
  open: null,
  best: ['toi'],
  dur: 1,
  cost: null,
  indoor: true,
  vibes: ['an-uong'],
  who: ['ban'],
  months: null,
  tips: null,
  src: null,
  ...over,
})

const rules = (over: Partial<Rules> = {}): Rules => ({
  mergePlaces: [],
  placeFixes: {},
  destFixes: {},
  notMoto: {},
  ...over,
})

describe('fillFrom', () => {
  test('bản gốc thắng, bản phụ chỉ điền chỗ trống', () => {
    const out = fillFrom(place('x', { address: 'A' }), place('x', { address: 'B', cost: [10, 20] }))
    expect(out.address).toBe('A')
    expect(out.cost).toEqual([10, 20])
  })

  test('không ghép hours của bản này với open của bản kia', () => {
    const out = fillFrom(
      place('x', { hours: 'Khoảng 15:00-23:00' }),
      place('x', { hours: '08:00-17:00', open: [8, 17] }),
    )
    expect(out.open).toBeNull()
    expect(out.hours).toBe('Khoảng 15:00-23:00')
  })

  test('từ khoá gộp không trùng, tối đa 5', () => {
    const out = fillFrom(place('x', { tags: ['a', 'b', 'c'] }), place('x', { tags: ['c', 'd', 'e', 'f'] }))
    expect(out.tags).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('mergeRaw', () => {
  test('gộp bản trùng và thêm trường của phiên bản 2', () => {
    const out = mergeRaw(
      {
        'hcm-nature': { destinations: [], places: [place('x'), place('y')] },
        'hcm-cafe-food': { destinations: [], places: [place('x', { address: 'B' })] },
      },
      rules({ mergePlaces: [{ keep: 'hcm-nature:x', drop: ['hcm-cafe-food:x'] }], placeFixes: { y: { name: 'Y' } } }),
    )
    expect(out.places.map((p) => p.id)).toEqual(['x', 'y'])
    expect(out.mergedCount).toBe(1)
    expect(out.places[0]).toMatchObject({ address: 'B', geo: 'approx', closed: null, closedDays: null })
    expect(out.places[1]?.name).toBe('Y')
  })

  test('còn id trùng mà chưa có luật thì báo lỗi', () => {
    const files = {
      'hcm-nature': { destinations: [], places: [place('x')] },
      'hcm-cafe-food': { destinations: [], places: [place('x')] },
    }
    expect(() => mergeRaw(files, rules())).toThrow('Trùng id địa điểm: x')
  })

  test('luật trỏ vào chỗ không có thì báo lỗi', () => {
    const files = { 'hcm-nature': { destinations: [], places: [place('x')] } }
    expect(() => mergeRaw(files, rules({ mergePlaces: [{ keep: 'hcm-nature:z', drop: [] }] }))).toThrow('hcm-nature:z')
    expect(() => mergeRaw(files, rules({ placeFixes: { z: {} } }))).toThrow('z')
  })

  test('vùng không chạy xe máy tới được mang access khác moto', () => {
    const dest = {
      id: 'dao',
      name: 'Đảo',
      region: 'far' as const,
      lat: 8.7,
      lng: 106.6,
      km: 280,
      rideH: 3,
      desc: '',
      months: null,
      motoNote: null,
      stayNote: null,
    }
    const out = mergeRaw(
      { 'far-overnight': { destinations: [dest, { ...dest, id: 'bien' }], places: [] } },
      rules({ notMoto: { dao: 'boat' } }),
    )
    expect(out.destinations.map((d) => d.access)).toEqual(['boat', 'moto'])
  })
})
