// Dựng data/geo.json từ kết quả dò địa chỉ: node scripts/data/geo.ts [--ask] [--list]
//   --ask   hỏi Photon những câu chưa có trong bộ nhớ tạm (chậm, khoảng 1 giây mỗi câu)
//   --list  in các chỗ lệch xa so với ước lượng và các chỗ nội thành chưa khớp
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { haversine } from '../../src/lib/geo.ts'
import type { Cat, Place } from '../../src/types.ts'
import { type Boundaries, kmOutsideArea } from './areas.ts'
import { GEO_NAMES, GEO_SKIP } from './geo-rules.ts'
import { hitsFor } from './geocode.ts'
import { loadCatalog, loadPatches, ROOT, readJson } from './load.ts'
import { bestMatch, cleanStreet, type GeoMatch, type Hit, parseAddress } from './match.ts'
import { fetchStreets, housesOn } from './overpass.ts'
import { placeOnStreet } from './streets.ts'

/** Ranh giới đã giản lược nên cho lệch một chút. */
const EDGE_KM = 0.3
const BUSINESS: Cat[] = ['cafe', 'food', 'activity']

export type GeoEntry = Omit<GeoMatch, 'by'> & { by: GeoMatch['by'] | 'between' | 'source' }

/** Bỏ kết quả nằm sai khu vực; quán trùng tên mà nằm ở đường khác là chi nhánh khác nên cũng bỏ. */
export function usableHits(p: Place, hits: Hit[], boundaries: Boundaries): Hit[] {
  const street = parseAddress(p.address)?.street
  return hits.filter((h) => {
    if ((kmOutsideArea(h, p.area, boundaries) ?? 0) > EDGE_KM) return false
    return !(BUSINESS.includes(p.cat) && street && h.street && cleanStreet(h.street) !== street)
  })
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const ask = args.includes('--ask')
  const boundaries = readJson<Boundaries>('data/boundaries.json')
  // Toạ độ người kiểm tra đọc được trên một trang.
  const read = new Map<string, { lat: number; lng: number; url: string }>()
  for (const patch of loadPatches()) {
    for (const [id, f] of Object.entries(patch.places ?? {})) {
      const c = f._coord
      if (c && typeof c === 'object' && 'lat' in c && 'lng' in c && 'url' in c) {
        read.set(id, { lat: Number(c.lat), lng: Number(c.lng), url: String(c.url) })
      }
    }
    for (const p of patch.addPlaces ?? []) {
      if (p._coord === 'khớp' && p.lat && p.lng)
        read.set(p.id, { lat: p.lat, lng: p.lng, url: 'OpenStreetMap, tra theo tên' })
    }
  }
  const fixed = existsSync(join(ROOT, 'data/geo-fixed.json'))
    ? readJson<Record<string, GeoEntry>>('data/geo-fixed.json')
    : {}
  const { places } = loadCatalog({ geo: false })
  const out: Record<string, GeoEntry> = {}
  const far: string[] = []
  const missing: string[] = []
  const locate = async (p: Place): Promise<GeoEntry | null> => {
    if (GEO_SKIP.has(p.id)) return null
    const hits = usableHits(p, await hitsFor(p, !ask), boundaries)
    const m = bestMatch(p, hits) ?? bestMatch({ name: GEO_NAMES[p.id] ?? p.name, address: null }, hits)
    if (m) return m
    const addr = parseAddress(p.address)
    if (!addr) return null
    const houses = housesOn(p.address ?? '', p).filter((h) => (kmOutsideArea(h, p.area, boundaries) ?? 0) <= EDGE_KM)
    const guess = placeOnStreet(addr.num, houses)
    return guess && { ...guess, by: 'between' }
  }
  if (ask) await fetchStreets(places.filter((p) => p.region === 'hcm').flatMap((p) => p.address ?? []))
  for (const p of places) {
    const given = read.get(p.id)
    const ok = given && (kmOutsideArea(given, p.area, boundaries) ?? 0) <= EDGE_KM
    const m =
      fixed[p.id] ??
      (await locate(p)) ??
      (given && ok ? { lat: given.lat, lng: given.lng, by: 'source' as const, label: given.url } : null)
    if (!m) {
      if (p.region === 'hcm') missing.push(`${p.id} | ${p.name} | ${p.address}`)
      continue
    }
    out[p.id] = m
    const km = haversine(p, m)
    if (km > 1.5) far.push(`${p.id} | ${km.toFixed(1)} km | ${p.address} | ${m.by}: ${m.label}`)
  }
  const lines = Object.keys(out)
    .sort()
    .map((id) => `${JSON.stringify(id)}: ${JSON.stringify(out[id])}`)
  writeFileSync(join(ROOT, 'data/geo.json'), `{\n${lines.join(',\n')}\n}\n`)
  const city = places.filter((p) => p.region === 'hcm')
  const done = city.filter((p) => out[p.id]).length
  console.log(
    `nội thành ${done}/${city.length} (${Math.round((100 * done) / city.length)}%), tất cả ${lines.length}/${places.length}`,
  )
  if (args.includes('--list')) console.log(`\nLỆCH XA:\n${far.join('\n')}\n\nCHƯA KHỚP:\n${missing.join('\n')}`)
}
