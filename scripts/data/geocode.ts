// Dò toạ độ từng chỗ bằng Photon (dữ liệu OpenStreetMap, miễn phí, không cần khoá).
// Dùng: node scripts/data/geocode.ts        kết quả hỏi được lưu tạm ở data/geocode-cache.json (không vào git)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Place } from '../../src/types.ts'
import { GEO_NAMES } from './geo-rules.ts'
import { loadCatalog, ROOT } from './load.ts'
import { type Hit, streetOnly } from './match.ts'

const CACHE = join(ROOT, 'data/geocode-cache.json')
const PAUSE_MS = 1100
/** Nửa cạnh khung tìm quanh toạ độ ước lượng, tính bằng độ (0,1 độ khoảng 11 km). */
const BOX = { hcm: 0.09, near: 0.2, far: 0.25 }

interface PhotonFeature {
  properties: { name?: string; housenumber?: string; street?: string }
  geometry: { coordinates: [number, number] }
}

export function queriesFor(p: Place): string[] {
  const bare = (s: string) =>
    s
      .replace(/\(.*?\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const out = [bare(p.name)]
  const first = p.address?.split(',')[0]
  if (first && /\d/.test(first)) out.push(bare(first))
  const alias = GEO_NAMES[p.id]
  if (alias) out.unshift(alias)
  const street = streetOnly(p.address)
  if (street) out.push(street)
  return out
}

const cache: Record<string, Hit[]> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {}

async function photon(q: string, p: Place, cacheOnly: boolean): Promise<Hit[]> {
  const b = BOX[p.region]
  const bbox = [p.lng - b, p.lat - b, p.lng + b, p.lat + b].map((v) => v.toFixed(3)).join(',')
  const key = `${q}|${bbox}`
  const cached = cache[key]
  if (cached) return cached
  if (cacheOnly) return []
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&bbox=${bbox}&lat=${p.lat}&lon=${p.lng}&limit=10`
  const res = await fetch(url, { headers: { 'user-agent': 'xach-xe-data-check' }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`photon ${res.status}`)
  const json = (await res.json()) as { features: PhotonFeature[] }
  const hits = json.features.map((f) => ({
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    name: f.properties.name ?? null,
    house: f.properties.housenumber ?? null,
    street: f.properties.street ?? null,
  }))
  cache[key] = hits
  writeFileSync(CACHE, JSON.stringify(cache))
  await new Promise((r) => setTimeout(r, PAUSE_MS))
  return hits
}

export async function hitsFor(p: Place, cacheOnly = false): Promise<Hit[]> {
  const out: Hit[] = []
  for (const q of queriesFor(p)) {
    try {
      out.push(...(await photon(q, p, cacheOnly)))
    } catch (e) {
      console.error(`${p.id}: ${e instanceof Error ? e.message : e}`)
      await new Promise((r) => setTimeout(r, 5000))
    }
  }
  return out
}

if (import.meta.main) {
  const { places } = loadCatalog({ geo: false })
  let n = 0
  for (const p of places) {
    await hitsFor(p)
    if (++n % 50 === 0) console.log(`${n}/${places.length}`)
  }
  console.log(`xong ${n} chỗ, ${Object.keys(cache).length} câu hỏi`)
}
