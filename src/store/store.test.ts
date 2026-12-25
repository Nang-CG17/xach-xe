import { describe, expect, test } from 'vitest'
import { makePlace } from '../engine/testkit'
import type { Keo } from '../types'
import { DATA_VERSION, emptyData, readData } from './data'
import { createUserStore, type Vault } from './user'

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

/** Một chỗ cất chung cho nhiều tab. */
function box(raw: unknown) {
  let value = raw
  const vault: Vault = {
    read: async () => structuredClone(value),
    change: async (fn) => {
      value = structuredClone(fn(structuredClone(value)))
    },
  }
  return { vault, read: () => value }
}

describe('kho người dùng', () => {
  test('đọc lên rồi ghi xuống đúng thứ vừa đổi', async () => {
    const b = box({ ...emptyData(), home })
    const s = createUserStore(b.vault)
    expect(s.getState().ready).toBe(false)
    await s.getState().load()
    expect(s.getState().data.home).toEqual(home)
    s.getState().update({ theme: 'dark' })
    await flush()
    expect(b.read()).toEqual({ ...emptyData(), home, theme: 'dark' })
    expect(s.getState().problem).toBeNull()
  })
  test('hai tab cùng mở: tab cũ lưu không xoá mất thứ tab kia vừa lưu', async () => {
    const b = box({ ...emptyData(), wishlist: ['cũ'] })
    const [one, two] = [createUserStore(b.vault), createUserStore(b.vault)]
    await Promise.all([one.getState().load(), two.getState().load()])
    one.getState().update({ challenges: ['2026-W52'] })
    one.getState().update((d) => ({ wishlist: ['một', ...d.wishlist] }))
    await flush()
    two.getState().update((d) => ({ wishlist: ['hai', ...d.wishlist] }))
    await flush()
    expect(b.read()).toMatchObject({ challenges: ['2026-W52'], wishlist: ['hai', 'một', 'cũ'] })
    expect(two.getState().data.challenges).toEqual(['2026-W52'])
    await one.getState().sync()
    expect(one.getState().data).toEqual(two.getState().data)
  })
  test('đọc lại mà không có gì mới thì giữ nguyên đối tượng cũ', async () => {
    const s = createUserStore(box({ ...emptyData(), home }).vault)
    await s.getState().load()
    const before = s.getState().data
    await s.getState().sync()
    expect(s.getState().data).toBe(before)
  })
  test('máy không cho đọc hay ghi: vẫn dùng được và biết là không lưu được', async () => {
    const no = async () => {
      throw new Error('hết chỗ')
    }
    const s = createUserStore({ read: no, change: no })
    await s.getState().load()
    s.getState().update({ home })
    await flush()
    expect(s.getState()).toMatchObject({ ready: true, problem: 'blocked', data: { home } })
    expect(await s.getState().replace(emptyData())).toBe(false)
    expect(s.getState().data.home).toEqual(home)
  })
  test('ghi hỏng một lần thì lần sau ghi bù', async () => {
    const b = box(emptyData())
    let broken = true
    const s = createUserStore({
      read: b.vault.read,
      change: async (fn) => {
        if (broken) throw new Error('hết chỗ')
        await b.vault.change(fn)
      },
    })
    await s.getState().load()
    s.getState().update({ home })
    await flush()
    broken = false
    s.getState().update({ theme: 'dark' })
    await flush()
    expect(b.read()).toMatchObject({ home, theme: 'dark' })
    expect(s.getState().problem).toBeNull()
  })
  test('gặp dữ liệu của bản app mới hơn thì không ghi đè, trừ khi người dùng bảo xoá sạch', async () => {
    const newer = { version: DATA_VERSION + 1 }
    const b = box(newer)
    const s = createUserStore(b.vault)
    await s.getState().load()
    s.getState().update({ home })
    await flush()
    expect(await s.getState().replace(emptyData())).toBe(false)
    expect(b.read()).toEqual(newer)
    expect(s.getState().problem).toBe('newer')
    expect(await s.getState().replace(emptyData(), true)).toBe(true)
    expect(b.read()).toEqual(emptyData())
    expect(s.getState()).toMatchObject({ problem: null, data: emptyData() })
  })
})
