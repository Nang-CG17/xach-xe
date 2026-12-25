import { expect, test } from 'vitest'
import { makePlace } from '../engine/testkit'
import type { Keo } from '../types'
import { emptyData } from './data'
import { hide, removeCustom, saveCustom, toggleWish, unhide } from './personal'

const keo = { id: 'c:a', stops: [{ placeId: 'a', arrive: 1, stay: 1 }] } as unknown as Keo
const round = { ask: {} as never, keos: [keo], seen: [], left: 2 }

test('bấm tim lần đầu thì lưu lên đầu, bấm lần nữa thì bỏ', () => {
  const d = { ...emptyData(), wishlist: ['b'] }
  expect(toggleWish(d, 'a')).toEqual({ wishlist: ['a', 'b'] })
  expect(toggleWish(d, 'b')).toEqual({ wishlist: [] })
})

test('ẩn: rời danh sách muốn đi, bỏ lượt bốc đang có chỗ đó, không ẩn hai lần', () => {
  const d = { ...emptyData(), wishlist: ['a', 'b'], hidden: ['a'], round }
  expect(hide(d, 'a')).toEqual({ hidden: ['a'], wishlist: ['b'], round: null })
  expect(hide(d, 'b').round).toBe(round)
  expect(unhide(d, 'a')).toEqual({ hidden: [] })
})

test('chỗ tự thêm: sửa thì đè lên, xoá thì sạch mọi danh sách', () => {
  const [a, b] = [makePlace('a', { custom: true }), makePlace('b', { custom: true })]
  const d = { ...emptyData(), custom: [b, a], wishlist: ['a'], round }
  const edited = { ...a, name: 'Tên mới' }
  expect(saveCustom(d, edited)).toEqual({ custom: [edited, b] })
  expect(removeCustom(d, 'a')).toEqual({ round: null, wishlist: [], hidden: [], custom: [b] })
})
