import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { makePlace } from '../engine/testkit'
import type { DataFile, Place } from '../types'
import { searcher } from './search'

const places = (JSON.parse(readFileSync('public/data/places.json', 'utf8')) as DataFile<Place>).items
const find = (text: string) => {
  const f = searcher(text)
  if (!f) return places
  return places
    .flatMap((p) => {
      const s = f(p)
      return s === null ? [] : [{ p, s }]
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p)
}

describe('tìm trong kho thật', () => {
  test('"ca phe yen tinh" ra toàn quán cà phê yên tĩnh', () => {
    const got = find('ca phe yen tinh')
    expect(got.length).toBeGreaterThan(5)
    for (const p of got.slice(0, 10)) {
      expect(p.cat).toBe('cafe')
      expect(p.vibes.includes('yen-tinh') || /yên tĩnh/i.test(`${p.desc} ${p.tags.join(' ')}`)).toBe(true)
    }
    expect(got).toEqual(find('Cà phê yên tĩnh'))
  })
  test('gõ tên, có dấu hay không, thì chỗ đó đứng đầu', () => {
    expect(find('ho thi ky')[0]?.id).toBe('cho-hoa-ho-thi-ky')
    expect(find('Bún bò Huế 14B')[0]?.id).toBe('bun-bo-hue-14b')
  })
  test('gõ cả câu nói chuyện vẫn hiểu', () => {
    expect(find('mình muốn tìm bánh xèo').length).toBeGreaterThan(0)
    expect(find('đi đâu vui').length).toBeGreaterThan(0)
  })
  test('gõ dở chữ vẫn ra, chữ vô nghĩa thì không ra gì', () => {
    expect(find('landm').length).toBeGreaterThan(0)
    expect(find('zzzkhongco')).toEqual([])
  })
  test('quận 3 không lẫn quận 10 hay số nhà 3', () => {
    const got = find('an uong quan 3')
    expect(got.length).toBeGreaterThan(0)
    expect(new Set(got.map((p) => p.area))).toEqual(new Set(['Quận 3']))
  })
  test('có ngân sách thì bỏ chỗ đắt hơn và chỗ chưa rõ giá', () => {
    const got = find('ca phe duoi 50k')
    expect(got.length).toBeGreaterThan(0)
    for (const p of got) expect(p.cost?.[0] ?? 999).toBeLessThanOrEqual(50)
  })
})

test('ô tìm trống thì không lọc gì', () => {
  expect(searcher('   ')).toBeNull()
})

test('từ còn lại ngoài ý muốn vẫn phải có trong mô tả', () => {
  const f = searcher('ca phe ho con rua')
  expect(f?.(makePlace('a', { cat: 'cafe', name: 'Quán A', desc: 'nhìn ra hồ Con Rùa' }))).not.toBeNull()
  expect(f?.(makePlace('b', { cat: 'cafe', name: 'Quán B' }))).toBeNull()
})
