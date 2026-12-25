import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mergeRaw, type RawData } from './merge.ts'
import { applyPatch, type Catalog, type Patch } from './patch.ts'
import { DEST_FIXES, MERGE_PLACES, NOT_MOTO, PLACE_FIXES, RAW_FILES } from './rules.ts'

export const ROOT = join(import.meta.dirname, '../..')

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as T
}

export function loadPatches(): Patch[] {
  return readdirSync(join(ROOT, 'data/patches'))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => readJson<Patch>(`data/patches/${f}`))
}

/** Dữ liệu thô -> gộp trùng -> chồng các file vá -> toạ độ đã đối chiếu. geo: false để lấy toạ độ ước lượng ban đầu. */
export function loadCatalog({ geo: useGeo = true } = {}): Catalog & { mergedCount: number } {
  const raw = Object.fromEntries(RAW_FILES.map((f) => [f, readJson<RawData>(`data/raw/${f}.json`)]))
  const merged = mergeRaw(raw, {
    mergePlaces: MERGE_PLACES,
    placeFixes: PLACE_FIXES,
    destFixes: DEST_FIXES,
    notMoto: NOT_MOTO,
  })
  let catalog: Catalog = { places: merged.places, destinations: merged.destinations, events: [] }
  for (const patch of loadPatches()) catalog = applyPatch(catalog, patch)
  if (useGeo && existsSync(join(ROOT, 'data/geo.json'))) {
    const geo = readJson<Record<string, { lat: number; lng: number }>>('data/geo.json')
    catalog.places = catalog.places.map((p) => {
      const g = geo[p.id]
      return g ? { ...p, lat: g.lat, lng: g.lng, geo: 'exact' } : p
    })
  }
  return { ...catalog, mergedCount: merged.mergedCount }
}
