import { expect, test } from 'vitest'
import { at, HOME, makePlace, makeVisit } from '../../engine/testkit'
import { DATA_VERSION, emptyData } from '../../store/data'
import { backupName, readBackup, writeBackup } from './backup'

const visits = [makeVisit('a', { id: 'v-1', hasPhoto: true }), makeVisit('b', { id: 'v-2', hasPhoto: true })]
const data = { ...emptyData(), home: HOME, visits, custom: [makePlace('r', { custom: true })], wishlist: ['z'] }
const jpg = 'data:image/jpeg;base64,/9j/4AAQ'

test('xuất rồi nhập lại thấy đủ, kể cả ảnh', () => {
  const photos: [string, string][] = [
    ['v-1', jpg],
    ['v-2', jpg],
  ]
  expect(readBackup(writeBackup(data, photos, at(9)).join(''))).toEqual({ ok: true, data, photos, lost: 0 })
  expect(readBackup(writeBackup(emptyData(), [], at(9)).join(''))).toMatchObject({ ok: true, photos: [] })
})

test('thiếu ảnh thì dấu vẫn còn, chỉ bỏ cờ ảnh; ảnh lạ thì không nhận', () => {
  const got = readBackup(
    writeBackup(
      data,
      [
        ['v-1', jpg],
        ['v-2', 'javascript:alert(1)'],
        ['la', jpg],
      ],
      at(9),
    ).join(''),
  )
  if (!got.ok) throw new Error('không đọc được')
  expect(got.photos.map(([id]) => id)).toEqual(['v-1'])
  expect(got.data.visits.map((v) => v.hasPhoto)).toEqual([true, false])
})

test('file lạ, file hỏng, file của bản mới hơn', () => {
  expect(readBackup('không phải json')).toEqual({ ok: false, why: 'bad' })
  expect(readBackup('{"app":"khac","data":{"version":1}}')).toEqual({ ok: false, why: 'bad' })
  expect(readBackup('{"app":"xach-xe"}')).toEqual({ ok: false, why: 'bad' })
  const newer = { app: 'xach-xe', data: { version: DATA_VERSION + 1 } }
  expect(readBackup(JSON.stringify(newer))).toEqual({ ok: false, why: 'newer' })
})

test('tên file theo ngày', () => {
  expect(backupName(at(9))).toBe('xach-xe-2026-12-26.json')
})
