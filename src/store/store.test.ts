import { describe, expect, test, vi } from 'vitest'
import { makePlace } from '../engine/testkit'
import type { Keo } from '../types'
import { DATA_VERSION, emptyData, readData, type UserData } from './data'
import { createUserStore } from './user'

const home = { label: 'Quận 3', lat: 10.78, lng: 106.68 }
const keo: Keo = {
  id: 'c:a',
  kind: 'city',
  destId: null,
  title: 'A',
  subtitle: '',
  stops: [{ placeId: 'a', arrive: 1, stay: 1 }],
  start: 0,
  end: 2,
  km: 1,
  rideMin: 5,
  cost: null,
  unpriced: 1,
  weather: null,
  reasons: [],
  score: 0,
}
const flush = () => new Promise((r) => setTimeout(r, 0))

describe('đọc dữ liệu đã lưu', () => {
  test('máy mới tinh thì ra dữ liệu trống', () => {
    expect(readData(undefined)).toEqual(emptyData())
    expect(readData('rác')).toEqual(emptyData())
  })
  test('phần hỏng bị bỏ riêng, phần lành giữ nguyên', () => {
    const plans = [
      { keo, savedAt: 1, status: 'planned' },
      { keo: { id: 'thiếu' }, savedAt: 1, status: 'planned' },
    ]
    const out = readData({ version: 1, home, theme: 'xanh', round: { ask: null }, plans })
    expect(out).toEqual({ ...emptyData(), home, plans: [plans[0]] })
  })
  test('nâng từ bản 1 lên giữ nguyên thứ cũ, các danh sách mới để trống', () => {
    const old = { version: 1, home, theme: 'dark', round: null, plans: [{ keo, savedAt: 1, status: 'planned' }] }
    expect(readData(old)).toEqual({
      ...old,
      version: DATA_VERSION,
      wishlist: [],
      hidden: [],
      custom: [],
      visits: [],
      challenges: [],
    })
  })
  test('chỗ tự thêm bị hỏng thì bỏ riêng chỗ đó', () => {
    const good = makePlace('rieng-1', { custom: true })
    const out = readData({ ...emptyData(), custom: [good, { id: 'rieng-2' }], wishlist: ['a', 3] })
    expect(out?.custom).toEqual([good])
    expect(out?.wishlist).toEqual(['a'])
  })
  test('dữ liệu của bản app mới hơn thì không đụng vào', () => {
    expect(readData({ version: DATA_VERSION + 1, home })).toBeNull()
  })
})

describe('kho người dùng', () => {
  test('đọc lên rồi ghi xuống đúng thứ vừa đổi', async () => {
    const write = vi.fn(async (_: UserData) => {})
    const s = createUserStore({ read: async () => ({ ...emptyData(), home }), write })
    expect(s.getState().ready).toBe(false)
    await s.getState().load()
    expect(s.getState().data.home).toEqual(home)
    s.getState().update({ theme: 'dark' })
    await flush()
    expect(write).toHaveBeenLastCalledWith({ ...emptyData(), home, theme: 'dark' })
    expect(s.getState().saveFailed).toBe(false)
  })
  test('máy không cho đọc hay ghi: vẫn dùng được và biết là không lưu được', async () => {
    const fail = async () => {
      throw new Error('hết chỗ')
    }
    const s = createUserStore({ read: fail, write: fail })
    await s.getState().load()
    s.getState().update({ home })
    await flush()
    expect(s.getState()).toMatchObject({ ready: true, saveFailed: true, data: { home } })
  })
  test('gặp dữ liệu của bản app mới hơn thì không ghi đè', async () => {
    const write = vi.fn(async (_: UserData) => {})
    const s = createUserStore({ read: async () => ({ version: DATA_VERSION + 1 }), write })
    await s.getState().load()
    s.getState().update({ home })
    await flush()
    expect(write).not.toHaveBeenCalled()
    expect(s.getState().saveFailed).toBe(true)
  })
})
