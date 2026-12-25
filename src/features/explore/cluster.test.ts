import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { DataFile, Place } from '../../types'
import { cluster } from './cluster'

const places = (JSON.parse(readFileSync('public/data/places.json', 'utf8')) as DataFile<Place>).items

test('thu nhỏ thì gom, phóng to thì tách, không rơi mất chỗ nào', () => {
  const counts = [6, 10, 13, 17].map((z) => {
    const got = cluster(places, z)
    expect(got.flatMap((c) => c.ids).sort()).toEqual(places.map((p) => p.id).sort())
    return got.length
  })
  expect(counts).toEqual([...counts].sort((a, b) => a - b))
  expect(counts[0]).toBeLessThan(25)
  expect(counts[3]).toBeGreaterThan(300)
})

test('hai chỗ trùng toạ độ luôn chung một cụm', () => {
  const at = { lat: 10.77, lng: 106.7 }
  expect(
    cluster(
      [
        { id: 'a', ...at },
        { id: 'b', ...at },
      ],
      19,
    ),
  ).toEqual([{ key: 'a', ...at, ids: ['a', 'b'] }])
})
