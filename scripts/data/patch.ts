import type { Destination, NewsItem, Place, PlaceEvent } from '../../src/types.ts'

/** Trường bắt đầu bằng "_" là ghi chú của người kiểm tra, không vào app. */
export type Fields<T> = Partial<T> & { [note: `_${string}`]: unknown }

export interface Patch {
  date: string
  note: string
  places?: Record<string, Fields<Place>>
  destinations?: Record<string, Fields<Destination>>
  /** Đổi ngày hoặc thông tin của sự kiện đã có. Sự kiện bị huỷ thì cho start và end về hôm trước ngày chạy, app tự thôi hiện. */
  events?: Record<string, Fields<PlaceEvent>>
  addPlaces?: (Fields<Place> & { id: string })[]
  addDestinations?: (Fields<Destination> & { id: string })[]
  addEvents?: (Fields<PlaceEvent> & { id: string })[]
  /** id -> lý do bỏ. Chỉ dùng cho chỗ chưa phát hành. */
  drop?: Record<string, string>
  /** Điều đáng kể với người dùng, hiện ở mục "Mới tuần này". */
  news?: NewsItem[]
}

export interface Catalog {
  places: Place[]
  destinations: Destination[]
  events: PlaceEvent[]
}

const PLACE_DEFAULTS = { closedDays: null, geo: 'approx', srcDate: null, checkedAt: null, closed: null } as const

export function publicFields<T extends object>(fields: T): T {
  return Object.fromEntries(Object.entries(fields).filter(([k]) => !k.startsWith('_'))) as T
}

/** Chồng một file vá lên kho. Ném lỗi khi vá vào chỗ không có hoặc thêm chỗ đã có. */
export function applyPatch(base: Catalog, patch: Patch): Catalog {
  const places = new Map(base.places.map((p) => [p.id, p]))
  const destinations = new Map(base.destinations.map((d) => [d.id, d]))
  const events = new Map(base.events.map((e) => [e.id, e]))

  for (const [id, fields] of Object.entries(patch.places ?? {})) {
    const p = places.get(id)
    if (!p) throw new Error(`${patch.note}: vá chỗ không có: ${id}`)
    places.set(id, { ...p, checkedAt: patch.date, ...publicFields(fields), id })
  }
  for (const [id, fields] of Object.entries(patch.destinations ?? {})) {
    const d = destinations.get(id)
    if (!d) throw new Error(`${patch.note}: vá vùng không có: ${id}`)
    destinations.set(id, { ...d, checkedAt: patch.date, ...publicFields(fields), id })
  }
  for (const [id, fields] of Object.entries(patch.events ?? {})) {
    const e = events.get(id)
    if (!e) throw new Error(`${patch.note}: vá sự kiện không có: ${id}`)
    events.set(id, { ...e, checkedAt: patch.date, ...publicFields(fields), id })
  }
  for (const p of patch.addPlaces ?? []) {
    if (places.has(p.id)) throw new Error(`${patch.note}: thêm chỗ đã có: ${p.id}`)
    places.set(p.id, { ...PLACE_DEFAULTS, checkedAt: patch.date, ...publicFields(p) } as Place)
  }
  for (const d of patch.addDestinations ?? []) {
    if (destinations.has(d.id)) throw new Error(`${patch.note}: thêm vùng đã có: ${d.id}`)
    destinations.set(d.id, { checkedAt: patch.date, ...publicFields(d) } as Destination)
  }
  for (const e of patch.addEvents ?? []) {
    if (events.has(e.id)) throw new Error(`${patch.note}: thêm sự kiện đã có: ${e.id}`)
    events.set(e.id, { checkedAt: patch.date, ...publicFields(e) } as PlaceEvent)
  }
  for (const id of Object.keys(patch.drop ?? {})) {
    if (!places.delete(id) && !destinations.delete(id) && !events.delete(id)) {
      throw new Error(`${patch.note}: bỏ thứ không có: ${id}`)
    }
  }
  return { places: [...places.values()], destinations: [...destinations.values()], events: [...events.values()] }
}
