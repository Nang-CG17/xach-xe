// Lấy các số nhà đã có trên một con đường từ OpenStreetMap qua Overpass (miễn phí, không cần khoá).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { haversine } from '../../src/lib/geo.ts'
import type { LatLng } from '../../src/types.ts'
import { ROOT } from './load.ts'
import { cleanStreet, parseAddress } from './match.ts'
import { type House, parseHouses } from './streets.ts'

const CACHE = join(ROOT, 'data/houses-cache.json')
/** Cả TP.HCM trừ Cần Giờ, Củ Chi: nơi có số nhà trên bản đồ. */
const CITY = '10.65,106.52,10.92,106.88'
const PER_QUERY = 5
/** Máy chủ công cộng chặn khi hỏi dồn. */
const PAUSE_MS = 5000
/** Đường cùng tên ở quận khác không tính. */
const NEAR_KM = 6
/** "Đường số 1" phường nào cũng có nên chỉ nhận khi sát điểm ước lượng. */
const NEAR_NUMBERED_KM = 1.5

type Cache = Record<string, House[]>
const cache: Cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {}

/** Tên đường còn dấu, lấy từ địa chỉ, vì Overpass so chữ có dấu. */
export function accentedStreet(address: string): string | null {
  const street = parseAddress(address)?.street
  for (const part of address.normalize('NFC').split(/[,(]/)) {
    const words = part.trim().split(/\s+/)
    for (let i = 1; i < words.length; i++) {
      const tail = words.slice(i).join(' ')
      if (cleanStreet(tail) === street) return tail.replace(/^(đường|phố|đại lộ)\s+/iu, '')
    }
  }
  return null
}

/** Hỏi một lần cho nhiều con đường, chỉ những đường chưa có trong bộ nhớ tạm. */
export async function fetchStreets(addresses: string[]): Promise<void> {
  const names = new Map<string, string>()
  for (const a of addresses) {
    const name = accentedStreet(a)
    if (name && !cache[cleanStreet(name)]) names.set(cleanStreet(name), name)
  }
  const todo = [...names]
  for (let i = 0; i < todo.length; i += PER_QUERY) {
    const batch = todo.slice(i, i + PER_QUERY)
    // Dấu ngoặc và dấu nháy có thể làm hỏng câu hỏi nên chỉ giữ chữ, số và khoảng trắng.
    const any = batch.map(([, name]) => name.replace(/[^\p{L}\p{N} ]/gu, '.')).join('|')
    const query = `[out:json][timeout:50];nwr["addr:housenumber"]["addr:street"~"^(Đường |Phố )?(${any})$"](${CITY});out center tags;`
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'user-agent': 'xach-xe-data-check' },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(55_000),
      })
      if (!res.ok) throw new Error(`overpass ${res.status}`)
      const houses = parseHouses(((await res.json()) as { elements: Parameters<typeof parseHouses>[0] }).elements)
      for (const [key] of batch) cache[key] = houses.filter((h) => h.street === key)
      writeFileSync(CACHE, JSON.stringify(cache))
    } catch (e) {
      console.error(`${any}: ${e instanceof Error ? e.message : e}`)
    }
    await new Promise((r) => setTimeout(r, PAUSE_MS))
  }
}

export function housesOn(address: string, near: LatLng): House[] {
  const street = parseAddress(address)?.street
  const limit = street && /^(so )?\w?\d+\w?$/.test(street) ? NEAR_NUMBERED_KM : NEAR_KM
  return (street && cache[street]?.filter((h) => haversine(h, near) < limit)) || []
}
