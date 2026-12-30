import { expect, test } from 'vitest'
import { makePlace } from '../../src/engine/testkit.ts'
import type { NewsItem } from '../../src/types.ts'
import { checkNews, newsOf } from './news.ts'

const item = (id: string, over: Partial<NewsItem> = {}): NewsItem => ({ id, kind: 'new', text: 'Quán mới', ...over })

test('gom theo ngày, mới nhất trước, bỏ file vá không có tin', () => {
  const weeks = newsOf([
    { date: '2027-01-07', news: [item('a')] },
    { date: '2027-01-14' },
    { date: '2027-01-14', news: [item('b')] },
    { date: '2027-01-14', news: [item('c')] },
  ])
  expect(weeks.map((w) => [w.date, w.items.map((x) => x.id)])).toEqual([
    ['2027-01-14', ['b', 'c']],
    ['2027-01-07', ['a']],
  ])
})

test('hai lượt một ngày nói về cùng một chỗ thì giữ tin sau', () => {
  const [week] = newsOf([
    { date: '2027-01-14', news: [item('a', { text: 'cũ' }), item('b')] },
    { date: '2027-01-14', news: [item('a', { text: 'mới' })] },
  ])
  expect(week?.items.map((x) => [x.id, x.text])).toEqual([
    ['b', 'Quán mới'],
    ['a', 'mới'],
  ])
})

test('tin phải trỏ tới chỗ có thật và khớp dữ liệu', () => {
  const c = { places: [makePlace('a'), makePlace('b', { closed: '2027-01-14' })], destinations: [], events: [] }
  const check = (...items: NewsItem[]) => checkNews([{ date: '2027-01-14', items }], c)
  expect(check(item('a'), item('b', { kind: 'closed' }))).toEqual([])
  expect(check(item('la'))).toHaveLength(1)
  expect(check(item('a', { kind: 'closed' }))).toHaveLength(1)
  expect(check(item('a', { text: ' ' }))).toHaveLength(1)
})
