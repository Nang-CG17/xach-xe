import { expect, test } from 'vitest'
import type { Place } from '../../src/types.ts'
import { applyPatch, type Catalog } from './patch.ts'

const base: Catalog = {
  places: [{ id: 'x', name: 'X', hours: null } as Place, { id: 'y', name: 'Y' } as Place],
  destinations: [],
  events: [],
}

test('vá trường, ghi ngày kiểm tra, bỏ ghi chú riêng', () => {
  const out = applyPatch(base, {
    date: '2026-12-26',
    note: 't',
    places: { x: { hours: '08:00-17:00', _evidence: ['https://example.com'] } },
  })
  expect(out.places[0]).toEqual({ id: 'x', name: 'X', hours: '08:00-17:00', checkedAt: '2026-12-26' })
  expect(out.places[1]).toEqual(base.places[1])
})

test('thêm và bỏ chỗ', () => {
  const out = applyPatch(base, { date: '2026-12-26', note: 't', addPlaces: [{ id: 'z' }], drop: { y: 'đã đóng' } })
  expect(out.places.map((p) => p.id)).toEqual(['x', 'z'])
  expect(out.places[1]).toMatchObject({ geo: 'approx', closed: null, checkedAt: '2026-12-26' })
})

test('vá, thêm, bỏ sai id thì báo lỗi chứ không im lặng', () => {
  const p = { date: '2026-12-26', note: 't' }
  expect(() => applyPatch(base, { ...p, places: { zz: {} } })).toThrow('zz')
  expect(() => applyPatch(base, { ...p, addPlaces: [{ id: 'x' }] })).toThrow('đã có: x')
  expect(() => applyPatch(base, { ...p, drop: { zz: '' } })).toThrow('zz')
})
