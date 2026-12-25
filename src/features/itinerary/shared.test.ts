import { expect, test } from 'vitest'
import { at, makeDest, makePlace } from '../../engine/testkit'
import { decodeKeo } from '../../lib/share'
import type { Keo, Place } from '../../types'
import { restoreKeo, shareUrl } from './shared'

const spots = new Map<string, Place>([
  ['a', makePlace('a', { name: 'Quán A', cost: [30, 50] })],
  ['b', makePlace('b', { name: 'Vườn B', cost: null, area: 'Quận 3' })],
])
const dests = new Map([['vung-tau', makeDest('vung-tau', { name: 'Vũng Tàu' })]])
const keo: Keo = {
  id: 'c:a',
  kind: 'city',
  destId: null,
  title: 'Quán A',
  subtitle: 'Quận 1 · Quận 3',
  stops: [
    { placeId: 'a', arrive: at(9), stay: 1 },
    { placeId: 'b', arrive: at(10.5), stay: 1.5 },
  ],
  start: at(8.5),
  end: at(12.5),
  km: 12.3,
  rideMin: 40,
  cost: [30, 50],
  unpriced: 1,
  weather: null,
  reasons: ['Gần nhà, chỉ 3 km'],
  score: 80,
}

test('người nhận thấy đúng lịch trình, không thấy gì về nhà người gửi', () => {
  const url = shareUrl(keo, { origin: 'https://x.test', pathname: '/xach-xe/' }) ?? ''
  expect(url).toMatch(/^https:\/\/x\.test\/xach-xe\/#\/k\/1_/)
  const shared = decodeKeo(url.split('#/k/')[1] ?? '')
  const got = shared && restoreKeo(shared, spots, dests)
  expect(got).toEqual({ ...keo, km: 0, rideMin: 0, reasons: [], score: 0 })
})

test('đi xa thì lấy tên vùng, máy không biết chỗ nào đó thì không mở', () => {
  const base = { start: at(6), end: at(20), stops: [{ placeId: 'a', arrive: at(9), stay: 1 }] }
  expect(restoreKeo({ ...base, id: 't:vung-tau', kind: 'trip' }, spots, dests)?.title).toBe('Vũng Tàu')
  expect(restoreKeo({ ...base, id: 't:mat-tieu', kind: 'trip' }, spots, dests)).toBeNull()
  const lost = [{ placeId: 'mat-tieu', arrive: at(9), stay: 1 }]
  expect(restoreKeo({ ...base, id: 'c:a', kind: 'city', stops: lost }, spots, dests)).toBeNull()
})
