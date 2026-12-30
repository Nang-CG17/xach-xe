import { describe, expect, test } from 'vitest'
import { makePlace } from '../../src/engine/testkit.ts'
import type { PlaceEvent } from '../../src/types.ts'
import { applyPatch, type Catalog, type Patch } from '../data/patch.ts'
import {
  checkWeekly,
  linksIn,
  nextWeeklyFile,
  pickEvents,
  pickReview,
  summary,
  vnDate,
  weekends,
  weeklyFiles,
} from './rules.ts'

const TODAY = '2027-01-07'
const says = (host: string, date = '2026-12') => ({ url: `https://${host}/bai`, date, says: 'còn mở' })
const event = (id: string, over: Partial<PlaceEvent> = {}) =>
  ({ ...makePlace(id), start: '2027-01-09', end: '2027-01-10', placeId: null, sure: true, ...over }) as PlaceEvent
const base: Catalog = {
  places: [makePlace('a', { checkedAt: '2026-12-26' }), makePlace('b', { checkedAt: '2026-12-20' })],
  destinations: [],
  events: [event('hoi')],
}
const check = (over: Partial<Patch>) => {
  const patch: Patch = { date: TODAY, note: 'tuần', ...over }
  return checkWeekly(patch, base, applyPatch(base, patch), TODAY)
}

test('ngày tính theo giờ Việt Nam', () => {
  expect(vnDate(Date.UTC(2027, 0, 7, 18))).toBe('2027-01-08')
})

test('hai cuối tuần tới, chạy đúng Chủ nhật thì tính cuối tuần đang có', () => {
  expect(weekends('2027-01-07')).toEqual([
    ['2027-01-09', '2027-01-10'],
    ['2027-01-16', '2027-01-17'],
  ])
  expect(weekends('2027-01-10')[0]).toEqual(['2027-01-09', '2027-01-10'])
  expect(weekends('2027-01-09')[0]).toEqual(['2027-01-09', '2027-01-10'])
})

test('soát chỗ lâu nhất trước, cùng ngày thì quán xá trước, bỏ chỗ đã đóng', () => {
  const at = '2026-12-26'
  const got = pickReview([
    makePlace('cong-vien', { cat: 'nature', checkedAt: at }),
    makePlace('quan', { cat: 'cafe', checkedAt: at }),
    makePlace('bao-tang', { cat: 'culture', checkedAt: '2026-12-01' }),
    makePlace('dong', { cat: 'cafe', checkedAt: null, closed: at }),
  ])
  expect(got.map((p) => p.id)).toEqual(['bao-tang', 'quan', 'cong-vien'])
})

test('cùng ngày soát thì chỗ chưa qua lượt tuần nào lên trước, khác ngày thì vẫn theo ngày', () => {
  const at = '2026-12-26'
  const places = [
    makePlace('quan-roi', { cat: 'cafe', checkedAt: at }),
    makePlace('vuon-chua', { cat: 'nature', checkedAt: at }),
    makePlace('quan-cu-roi', { cat: 'cafe', checkedAt: '2026-12-01' }),
  ]
  const got = pickReview(places, new Set(['quan-roi', 'quan-cu-roi']))
  expect(got.map((p) => p.id)).toEqual(['quan-cu-roi', 'vuon-chua', 'quan-roi'])
})

test('chạy nhiều lượt một ngày thì file sau xếp sau file trước', () => {
  const day = '2026-12-26'
  const files = [`${day}-z-quyet-dinh.json`, '2026-12-19-zz-tuan.json']
  for (let i = 0; i < 9; i++) files.push(nextWeeklyFile(files, day) ?? 'hết')
  const made = files.slice(2)
  expect(made.slice(0, 2)).toEqual([`${day}-zz-tuan.json`, `${day}-zz-tuan2.json`])
  expect([...made].sort()).toEqual(made)
  expect(weeklyFiles(files, day)).toEqual(made)
  expect(weeklyFiles(files)[0]).toBe('2026-12-19-zz-tuan.json')
  expect(nextWeeklyFile(files, day)).toBeNull()
})

test('sự kiện cần coi lại: sắp tới hoặc chưa chắc ngày', () => {
  const list = [
    event('qua', { end: '2027-01-01' }),
    event('sap'),
    event('xa', { start: '2027-05-01', end: '2027-05-02' }),
    event('mo', { start: '2027-05-01', end: '2027-05-02', sure: false }),
  ]
  expect(pickEvents(list, TODAY).map((e) => e.id)).toEqual(['sap', 'mo'])
})

describe('luật của lượt tuần', () => {
  test('soát mà không có gì đổi thì không cần nguồn', () => {
    expect(check({ places: { a: {}, b: { _open: 'chưa thấy giá mới' } } })).toEqual([])
  })

  test('sửa phải có nguồn mới', () => {
    expect(check({ places: { a: { hours: '08:00-17:00' } } })).toHaveLength(1)
    expect(check({ places: { a: { hours: '08:00-17:00', _evidence: [says('x.vn', '2024-01')] } } })).toHaveLength(1)
    expect(check({ places: { a: { hours: '08:00-17:00', _evidence: [says('x.vn')] } } })).toEqual([])
  })

  test('báo đóng cửa cần hai trang khác nhau và một dòng tin', () => {
    const news = [{ id: 'a', kind: 'closed' as const, text: 'Quán nghỉ hẳn.' }]
    const closed = (...hosts: string[]) => ({ a: { closed: TODAY, _evidence: hosts.map((h) => says(h)) } })
    expect(check({ places: closed('x.vn', 'www.x.vn'), news })).toHaveLength(1)
    expect(check({ places: closed('x.vn', 'y.vn') })).toHaveLength(1)
    expect(check({ places: closed('x.vn', 'y.vn'), news })).toEqual([])
  })

  test('không đụng toạ độ, không bỏ chỗ, không quá trần', () => {
    expect(check({ places: { a: { lat: 1, _evidence: [says('x.vn')] } } })).toHaveLength(1)
    expect(check({ drop: { a: 'bỏ' } })).toHaveLength(2)
    const six = Array.from({ length: 6 }, (_, i) => ({ id: `n${i}`, _evidence: [says('x.vn'), says('y.vn')] }))
    const news = six.map(({ id }) => ({ id, kind: 'new' as const, text: 'Mới' }))
    expect(check({ addPlaces: six, news })).toEqual(['chỗ mới: 6, trần là 5'])
  })

  test('sự kiện đã qua, chữ lẫn link, sai ngày chạy đều bị chặn', () => {
    const _evidence = [says('x.vn')]
    expect(check({ addEvents: [{ id: 'cu', end: '2027-01-01', _evidence }] })).toHaveLength(1)
    expect(check({ places: { a: { tips: 'Coi ở https://x.vn', _evidence } } })).toHaveLength(1)
    expect(check({ date: '2027-01-01' })).toHaveLength(1)
    expect(check({ news: [{ id: 'hoi', kind: 'event', text: 'Tối nay có pháo hoa' }] })).toHaveLength(1)
    expect(check({ news: [{ id: 'hoi', kind: 'event', text: 'Tối 9/1 có pháo hoa' }] })).toEqual([])
  })
})

test('gom link để mở thử và tóm tắt lượt', () => {
  const patch: Patch = {
    date: TODAY,
    note: 't',
    places: { a: {}, b: { src: 'https://y.vn/1', _evidence: [says('x.vn')] } },
    addEvents: [{ id: 'e', src: 'https://y.vn/1' }],
  }
  expect(linksIn(patch)).toEqual(['https://x.vn/bai', 'https://y.vn/1'])
  expect(summary(patch)).toBe('1 sự kiện mới, 2 chỗ đã soát, 1 chỗ có sửa')
})
