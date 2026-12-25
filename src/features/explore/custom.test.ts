import { expect, test } from 'vitest'
import { buildAround } from '../../engine'
import { at, makeAsk, makeCtx, makeDest } from '../../engine/testkit'
import { emptyData, readData } from '../../store/data'
import { check, type Draft, EMPTY_DRAFT, toDraft, toPlace } from './custom'

const dests = new Map([['vung-tau', makeDest('vung-tau', { name: 'Vũng Tàu', region: 'near' })]])
const draft: Draft = { ...EMPTY_DRAFT, name: ' Quán nhà Bi ', where: 'Quận 2 (Thảo Điền, An Phú)' }

test('thiếu tên, thiếu khu, giờ điền một nửa thì nhắc', () => {
  expect(Object.keys(check(EMPTY_DRAFT))).toEqual(['name', 'where'])
  expect(check({ ...draft, open: '08:00' }).hours).toBeTruthy()
  expect(check({ ...draft, open: '08:00', close: '22:00' })).toEqual({})
})

test('bỏ trống thì để null, không đoán', () => {
  const p = toPlace(draft, 'rieng-1', dests)
  expect(p).toMatchObject({ name: 'Quán nhà Bi', area: 'Quận 2', open: null, cost: null, address: null, tips: null })
  expect(p?.geo).toBe('approx')
})

test('mở ra sửa thì thấy đúng những gì đã điền, và qua được kho lưu', () => {
  const full: Draft = {
    ...draft,
    name: 'Quán nhà Bi',
    address: '12 đường X',
    indoor: 'mixed',
    open: '17:30',
    close: '00:00',
    cost: '0',
    note: 'Gửi xe trong hẻm',
    pos: { lat: 10.8, lng: 106.75 },
  }
  const p = toPlace(full, 'rieng-1', dests)
  if (!p) throw new Error('không dựng được')
  expect(p.open).toEqual([17.5, 24])
  expect(p.cost).toEqual([0, 0])
  expect(toDraft(p)).toEqual(full)
  expect(readData({ ...emptyData(), custom: [p] })?.custom).toEqual([p])
})

test('chỗ tự thêm ở vùng xa gắn đúng vùng', () => {
  expect(toPlace({ ...draft, where: 'd:vung-tau' }, 'r', dests)).toMatchObject({ dest: 'vung-tau', region: 'near' })
  expect(toPlace({ ...draft, where: 'd:khong-co' }, 'r', dests)).toBeNull()
})

test('bốc kèo quanh chỗ tự thêm thì có chỗ đó', () => {
  const p = toPlace(draft, 'rieng-1', dests)
  if (!p) throw new Error('không dựng được')
  const keo = buildAround('p:rieng-1', makeAsk({ span: 'short', start: at(14) }), makeCtx({ places: [p] }))
  expect(keo?.stops.map((s) => s.placeId)).toContain('rieng-1')
})
