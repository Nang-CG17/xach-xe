import type { Ask, Home, Keo, Place, SavedKeo, Visit } from '../types'

/** Tăng số này khi đổi cấu trúc, và thêm một bước vào MIGRATIONS. */
export const DATA_VERSION = 3

export type Theme = 'auto' | 'light' | 'dark'

/** Một lượt bốc: yêu cầu, ba kèo đang hiện, các kèo đã hiện và số lần đổi còn lại. */
export interface Round {
  ask: Ask
  keos: Keo[]
  seen: string[]
  left: number
}

/** Mọi thứ app lưu trên máy người dùng. */
export interface UserData {
  version: typeof DATA_VERSION
  home: Home | null
  theme: Theme
  round: Round | null
  plans: SavedKeo[]
  /** Mã những chỗ muốn đi, mới lưu đứng trước. */
  wishlist: string[]
  /** Mã những chỗ không muốn thấy nữa. */
  hidden: string[]
  /** Chỗ người dùng tự thêm. */
  custom: Place[]
  /** Các dấu trong hộ chiếu. */
  visits: Visit[]
  /** Những tuần đã xong thử thách, dạng 2026-W52. Lưu lại để sau này đổi bộ thử thách không làm mất điểm cũ. */
  challenges: string[]
}

export const emptyData = (): UserData => ({
  version: DATA_VERSION,
  home: null,
  theme: 'auto',
  round: null,
  plans: [],
  wishlist: [],
  hidden: [],
  custom: [],
  visits: [],
  challenges: [],
})

type Raw = Record<string, unknown>

/** Bước thứ i đổi dữ liệu từ phiên bản i lên i + 1. */
const MIGRATIONS: Record<number, (raw: Raw) => Raw> = {
  // 2: thêm muốn đi, đã ẩn, chỗ tự thêm.
  1: (raw) => ({ ...raw, wishlist: [], hidden: [], custom: [] }),
  // 3: thêm hộ chiếu.
  2: (raw) => ({ ...raw, visits: [], challenges: [] }),
}

const CATS = ['cafe', 'food', 'nature', 'activity', 'culture', 'fun']

const isRaw = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x)
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

function isHome(x: unknown): x is Home {
  return isRaw(x) && isNum(x.lat) && isNum(x.lng) && typeof x.label === 'string'
}

function isKeo(x: unknown): x is Keo {
  return (
    isRaw(x) &&
    typeof x.id === 'string' &&
    typeof x.title === 'string' &&
    isNum(x.start) &&
    isNum(x.end) &&
    isNum(x.unpriced) &&
    Array.isArray(x.reasons) &&
    Array.isArray(x.stops) &&
    x.stops.length > 0 &&
    x.stops.every((s) => isRaw(s) && typeof s.placeId === 'string' && isNum(s.arrive) && isNum(s.stay))
  )
}

function isRound(x: unknown): x is Round {
  return (
    isRaw(x) &&
    isRaw(x.ask) &&
    isNum(x.ask.start) &&
    Array.isArray(x.ask.moods) &&
    Array.isArray(x.keos) &&
    x.keos.every(isKeo) &&
    Array.isArray(x.seen) &&
    isNum(x.left)
  )
}

const isCustom = (x: unknown): x is Place =>
  isRaw(x) &&
  x.custom === true &&
  typeof x.id === 'string' &&
  typeof x.name === 'string' &&
  CATS.includes(String(x.cat)) &&
  typeof x.area === 'string' &&
  isNum(x.lat) &&
  isNum(x.lng) &&
  isNum(x.dur) &&
  [x.tags, x.best, x.vibes, x.who].every(Array.isArray)

const isVisit = (x: unknown): x is Visit =>
  isRaw(x) &&
  typeof x.id === 'string' &&
  typeof x.placeId === 'string' &&
  isNum(x.at) &&
  isNum(x.rating) &&
  typeof x.note === 'string' &&
  typeof x.hasPhoto === 'boolean' &&
  (x.km === null || isNum(x.km)) &&
  isRaw(x.place) &&
  typeof x.place.name === 'string' &&
  CATS.includes(String(x.place.cat)) &&
  typeof x.place.area === 'string' &&
  isNum(x.place.lat) &&
  isNum(x.place.lng)

const list = <T>(x: unknown, ok: (v: unknown) => v is T): T[] => (Array.isArray(x) ? x.filter(ok) : [])
const isText = (x: unknown): x is string => typeof x === 'string'

const isPlan = (x: unknown): x is SavedKeo =>
  isRaw(x) && isKeo(x.keo) && isNum(x.savedAt) && ['planned', 'done', 'skipped'].includes(String(x.status))

/**
 * Đọc dữ liệu đã lưu, nâng lên phiên bản hiện tại. Phần nào hỏng thì bỏ riêng phần đó, giữ phần còn lại.
 * Trả về null khi dữ liệu do bản app mới hơn ghi: không hiểu thì không được ghi đè.
 */
export function readData(raw: unknown): UserData | null {
  const fresh = emptyData()
  if (!isRaw(raw) || !isNum(raw.version)) return fresh
  if (raw.version > DATA_VERSION) return null
  let data = raw
  for (let v = raw.version; v < DATA_VERSION; v++) data = MIGRATIONS[v]?.(data) ?? data
  return {
    version: DATA_VERSION,
    home: isHome(data.home) ? data.home : null,
    theme: data.theme === 'light' || data.theme === 'dark' ? data.theme : 'auto',
    round: isRound(data.round) ? data.round : null,
    plans: list(data.plans, isPlan),
    wishlist: list(data.wishlist, isText),
    hidden: list(data.hidden, isText),
    custom: list(data.custom, isCustom),
    visits: list(data.visits, isVisit),
    challenges: list(data.challenges, isText),
  }
}
