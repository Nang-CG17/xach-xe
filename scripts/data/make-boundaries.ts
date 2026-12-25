// Rút gọn ranh giới cấp huyện (geoBoundaries VNM ADM2 năm 2020, CC BY 3.0 IGO) thành data/boundaries.json.
// Chỉ chạy lại khi có khu vực mới: node scripts/data/make-boundaries.ts <file geojson tải về>
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Boundaries, type Ring, unitsOf } from './areas.ts'
import { loadCatalog, ROOT } from './load.ts'
import { fold } from './match.ts'

const TOLERANCE_DEG = 0.0006
const MAX_LAT = 13.2

interface Feature {
  properties: { shapeName: string }
  geometry: { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] }
}

/** Ramer-Douglas-Peucker. */
function simplify(ring: Ring): Ring {
  const first = ring[0]
  const last = ring[ring.length - 1]
  if (!first || !last || ring.length < 4) return ring
  let max = 0
  let index = 0
  const dx = last[0] - first[0]
  const dy = last[1] - first[1]
  const len = Math.hypot(dx, dy)
  for (let i = 1; i < ring.length - 1; i++) {
    const p = ring[i]
    if (!p) continue
    const d =
      len === 0
        ? Math.hypot(p[0] - first[0], p[1] - first[1])
        : Math.abs(dx * (first[1] - p[1]) - (first[0] - p[0]) * dy) / len
    if (d > max) {
      max = d
      index = i
    }
  }
  if (max <= TOLERANCE_DEG) return [first, last]
  return [...simplify(ring.slice(0, index + 1)).slice(0, -1), ...simplify(ring.slice(index))]
}

const round = (r: Ring): Ring => r.map(([x, y]) => [Number(x.toFixed(4)), Number(y.toFixed(4))])

const source = process.argv[2]
if (!source) throw new Error('Thiếu đường dẫn file geojson')
const { features } = JSON.parse(readFileSync(source, 'utf8')) as { features: Feature[] }
const { places, events } = loadCatalog()
const wanted = new Set([...places, ...events].flatMap((p) => unitsOf(p.area)))
const out: Boundaries = {}
for (const f of features) {
  const key = fold(f.properties.shapeName)
  if (!wanted.has(key)) continue
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  const south = polygons.filter((rings) => (rings[0]?.[0]?.[1] ?? 90) < MAX_LAT)
  const small = south.map((rings) => rings.map((r) => round(simplify(r))).filter((r) => r.length >= 4))
  const kept = small.filter((rings) => rings.length > 0)
  if (kept.length > 0) out[key] = [...(out[key] ?? []), ...kept]
}
writeFileSync(join(ROOT, 'data/boundaries.json'), `${JSON.stringify(out)}\n`)
const missing = [...new Set([...places, ...events].map((p) => p.area))].filter((a) => !unitsOf(a).some((u) => out[u]))
console.log(`${Object.keys(out).length} đơn vị. Khu vực chưa có ranh giới: ${missing.join(', ') || 'không'}`)
