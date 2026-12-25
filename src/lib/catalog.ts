import type { DataFile, Destination, Place, PlaceEvent } from '../types'

export interface Catalog {
  places: Place[]
  dests: Destination[]
  events: PlaceEvent[]
  /** Ngày dữ liệu được cập nhật lần cuối, YYYY-MM-DD. */
  updatedAt: string
}

const TIMEOUT_MS = 15_000

async function loadFile<T>(name: string, base: string, get: typeof fetch): Promise<DataFile<T>> {
  const res = await get(`${base}data/${name}.json`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!res.ok) throw new Error(`${name} ${res.status}`)
  const file = (await res.json()) as DataFile<T>
  if (file.version !== 2 || !Array.isArray(file.items)) throw new Error(`${name}: sai phiên bản dữ liệu`)
  return file
}

/**
 * Tải kho địa điểm. Ba file này được service worker lưu sẵn cùng app nên mất mạng vẫn đọc được.
 * Hỏng thì trả về null để màn hình hiện nút thử lại.
 */
export async function loadCatalog(
  base: string = import.meta.env.BASE_URL,
  get: typeof fetch = (...args) => fetch(...args),
): Promise<Catalog | null> {
  try {
    const [places, dests, events] = await Promise.all([
      loadFile<Place>('places', base, get),
      loadFile<Destination>('destinations', base, get),
      loadFile<PlaceEvent>('events', base, get),
    ])
    const updatedAt =
      [places, dests, events]
        .map((f) => f.updatedAt)
        .sort()
        .at(-1) ?? places.updatedAt
    return { places: places.items, dests: dests.items, events: events.items, updatedAt }
  } catch {
    return null
  }
}
