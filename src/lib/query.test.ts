import { describe, expect, test } from 'vitest'
import type { Place } from '../types'
import { fold, matchesSearch, parseQuery, queryScore } from './query'

const place = (over: Partial<Place>): Place => ({
  id: 'x',
  name: 'Quán X',
  cat: 'cafe',
  tags: [],
  area: 'Quận 1',
  region: 'hcm',
  dest: null,
  address: null,
  lat: 10.77,
  lng: 106.7,
  desc: '',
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
  closedDays: null,
  geo: 'approx',
  srcDate: null,
  checkedAt: null,
  closed: null,
  ...over,
})

test('fold bỏ dấu cả chữ đ', () => {
  expect(fold('Đường Rừng Sác ở Cần Giờ')).toBe('duong rung sac o can gio')
})

describe('parseQuery', () => {
  test('hiểu câu gõ tự nhiên', () => {
    const q = parseQuery('chỗ yên tĩnh ngắm hoàng hôn')
    expect(q.vibes).toEqual(expect.arrayContaining(['yen-tinh', 'ngam-canh']))
    expect(q.slots).toEqual(['hoang-hon'])
  })
  test.each([
    ['ăn gì dưới 200k', 200],
    ['khoảng 1 triệu', 1000],
    ['1tr5 cho hai đứa', 1500],
    ['đi đâu miễn phí', 0],
    ['đi biển', null],
  ])('ngân sách trong "%s"', (text, budget) => {
    expect(parseQuery(text).budget).toBe(budget)
  })
  test('câu rỗng thì không có gợi ý nào', () => {
    expect(parseQuery('  ')).toMatchObject({ tokens: [], vibes: [], cats: [], indoor: null, budget: null })
  })
  test('số phòng, số quận không bị hiểu là tiền', () => {
    expect(parseQuery('cà phê quận 3').budget).toBeNull()
    expect(parseQuery('10 kèo').budget).toBeNull()
  })
  test('"đẹp" và "chùa" chỉ khớp nguyên từ', () => {
    expect(parseQuery('xe đạp').vibes).not.toContain('song-ao')
    expect(parseQuery('chưa biết đi đâu').cats).toEqual([])
    expect(parseQuery('đi chùa').cats).toEqual(['culture'])
    expect(parseQuery('gần trung tâm').vibes).toEqual([])
  })
})

test('queryScore: không gõ gì thì không cộng trừ', () => {
  expect(queryScore(place({}), parseQuery(''))).toBe(0)
})

test('queryScore: đúng tên thì hơn chỉ đúng mô tả', () => {
  const q = parseQuery('bida')
  expect(queryScore(place({ name: 'Bida Sài Gòn' }), q)).toBeGreaterThan(queryScore(place({ desc: 'có bida' }), q))
})

describe('matchesSearch', () => {
  test('không dấu, đủ mọi từ', () => {
    const p = place({ name: 'Cà phê Đỗ Phủ', desc: 'Góc yên tĩnh' })
    expect(matchesSearch(p, 'ca phe yen tinh')).toBe(true)
    expect(matchesSearch(p, 'ca phe on ao')).toBe(false)
  })
})
