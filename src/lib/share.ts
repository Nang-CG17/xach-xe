import type { Keo, KeoKind, Stop } from '../types'
import { hashString } from './geo'

/**
 * Kèo rút gọn thành một đoạn chữ ngắn để đặt vào link và mã QR:
 *   1_<kiểm tra>_<loại>_<mã>_<giờ đi>_<giờ về>_<chặng>_<chặng>...
 * Mỗi chặng là <mã chỗ>.<phút sau giờ đi>.<phút ở lại>[.<ngày>], số viết hệ 36.
 * Đoạn kiểm tra để nhận ra link bị ứng dụng nhắn tin cắt mất đuôi.
 * Chỉ có mã địa điểm và giờ. Không gửi nơi ở, cũng không gửi quãng đường tính từ nhà.
 */
export const SHARE_VERSION = '1'

const MIN = 60_000
const KINDS: Record<string, KeoKind> = { c: 'city', t: 'trip', o: 'overnight' }
const ID = /^[a-z0-9-]{1,80}$/
const MAX_STOPS = 12
/** Dài hơn mức này thì không phải kèo của app: 5 ngày. */
const MAX_MINUTES = 5 * 24 * 60

export type SharedKeo = Pick<Keo, 'id' | 'kind' | 'stops' | 'start' | 'end'>

export const checksum = (body: string) => (hashString(body) % 36 ** 3).toString(36).padStart(3, '0')

export const to36 = (n: number) => Math.round(n).toString(36)

export function from36(s: string | undefined, max: number): number | null {
  if (!s || !/^[0-9a-z]{1,8}$/.test(s)) return null
  const n = Number.parseInt(s, 36)
  return n <= max ? n : null
}

/** Null khi kèo có chỗ mà máy khác không thể biết, ví dụ mã lạ. */
export function encodeKeo(keo: SharedKeo): string | null {
  const [kind = '', id = ''] = keo.id.split(':')
  if (!KINDS[kind] || !ID.test(id) || keo.stops.some((s) => !ID.test(s.placeId))) return null
  const start = Math.round(keo.start / MIN)
  const stops = keo.stops.map((s) =>
    [s.placeId, to36(s.arrive / MIN - start), to36(s.stay * 60), ...(s.day ? [s.day] : [])].join('.'),
  )
  const body = [kind, id, to36(start), to36(keo.end / MIN - start), ...stops].join('_')
  return `${SHARE_VERSION}_${checksum(body)}_${body}`
}

function decodeStop(raw: string, start: number): Stop | null {
  const [placeId = '', arriveRaw, stayRaw, dayRaw] = raw.split('.')
  const arrive = from36(arriveRaw, MAX_MINUTES)
  const stay = from36(stayRaw, MAX_MINUTES)
  if (!ID.test(placeId) || arrive === null || stay === null) return null
  const stop: Stop = { placeId, arrive: (start + arrive) * MIN, stay: stay / 60 }
  if (dayRaw === undefined) return stop
  return dayRaw === '1' ? { ...stop, day: 1 } : dayRaw === '2' ? { ...stop, day: 2 } : null
}

/** Đọc link người khác gửi. Thiếu, sai hoặc lạ phiên bản thì trả về null, không đoán. */
export function decodeKeo(code: string): SharedKeo | null {
  const [version, check, ...fields] = code.split('_')
  if (version !== SHARE_VERSION || check !== checksum(fields.join('_'))) return null
  const [kindRaw = '', id = '', startRaw, endRaw, ...rawStops] = fields
  const kind = KINDS[kindRaw]
  const start = from36(startRaw, Number.MAX_SAFE_INTEGER)
  const length = from36(endRaw, MAX_MINUTES)
  if (!kind || !ID.test(id) || start === null || length === null) return null
  if (rawStops.length === 0 || rawStops.length > MAX_STOPS) return null
  const stops = rawStops.flatMap((s) => decodeStop(s, start) ?? [])
  if (stops.length !== rawStops.length) return null
  return { id: `${kindRaw}:${id}`, kind, stops, start: start * MIN, end: (start + length) * MIN }
}
