import { expect, test } from 'vitest'
import { likeSample } from './session'

const sample = { text: '', cats: ['a'], on: false, pos: null }

test('chỉ nhận lại dữ liệu còn đúng dạng', () => {
  const saved = { text: 'phở', cats: [], on: true, pos: { lat: 1 } }
  expect(likeSample(sample, saved)).toEqual(saved)
  expect(likeSample(sample, { ...saved, cats: 'x' })).toBeNull()
  expect(likeSample(sample, { text: 'phở' })).toBeNull()
  expect(likeSample(sample, null)).toBeNull()
  expect(likeSample(sample, 'chữ')).toBeNull()
})
