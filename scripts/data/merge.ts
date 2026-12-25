import type { Access, Destination, Place } from '../../src/types.ts'
import type { MergeRule, RawFile, RawRef } from './rules.ts'

export type RawPlace = Omit<Place, 'closedDays' | 'geo' | 'srcDate' | 'checkedAt' | 'closed'>
export type RawDestination = Omit<Destination, 'access' | 'motoSrc' | 'checkedAt'>

export interface RawData {
  destinations: RawDestination[]
  places: RawPlace[]
}

export interface Rules {
  mergePlaces: MergeRule[]
  placeFixes: Record<string, Partial<Place>>
  destFixes: Record<string, Partial<Destination>>
  notMoto: Record<string, Access>
}

export interface Merged {
  places: Place[]
  destinations: Destination[]
  /** Số bản trùng đã gộp. */
  mergedCount: number
}

const MAX_TAGS = 5

/** Bản gốc thắng; bản phụ chỉ điền vào chỗ trống và góp từ khoá. */
export function fillFrom(base: RawPlace, extra: RawPlace): RawPlace {
  const out = { ...base }
  for (const key of ['address', 'cost', 'months', 'tips', 'src'] as const) {
    if (out[key] === null) Object.assign(out, { [key]: extra[key] })
  }
  // hours và open đi thành cặp, không lấy hours của bản này ghép với open của bản kia.
  if (out.hours === null && out.open === null) {
    out.hours = extra.hours
    out.open = extra.open
  }
  out.tags = [...new Set([...base.tags, ...extra.tags])].slice(0, MAX_TAGS)
  return out
}

/** Gộp các file thô thành một kho, ném lỗi nếu luật trỏ vào chỗ không có hoặc vẫn còn id trùng. */
export function mergeRaw(files: Partial<Record<RawFile, RawData>>, rules: Rules): Merged {
  const byRef = new Map<RawRef, RawPlace>()
  const destinations: Destination[] = []
  for (const [file, data] of Object.entries(files) as [RawFile, RawData][]) {
    for (const p of data.places) byRef.set(`${file}:${p.id}`, p)
    for (const d of data.destinations) {
      destinations.push({
        ...d,
        access: rules.notMoto[d.id] ?? 'moto',
        motoSrc: [],
        checkedAt: null,
        ...rules.destFixes[d.id],
      })
    }
  }

  let mergedCount = 0
  for (const rule of rules.mergePlaces) {
    let base = take(byRef, rule.keep)
    for (const ref of rule.drop) {
      base = fillFrom(base, take(byRef, ref))
      byRef.delete(ref)
      mergedCount++
    }
    byRef.set(rule.keep, { ...base, ...rule.set })
  }

  const places = [...byRef.values()].map(
    (p): Place => ({
      ...p,
      closedDays: null,
      geo: 'approx',
      srcDate: null,
      checkedAt: null,
      closed: null,
      ...rules.placeFixes[p.id],
    }),
  )
  assertUnique(places, 'địa điểm')
  assertUnique(destinations, 'vùng đến')
  const placeIds = new Set(places.map((p) => p.id))
  const unknown = Object.keys(rules.placeFixes).filter((id) => !placeIds.has(id))
  if (unknown.length > 0) throw new Error(`Luật sửa chỗ không tồn tại: ${unknown.join(', ')}`)
  return { places, destinations, mergedCount }
}

function take(byRef: Map<RawRef, RawPlace>, ref: RawRef): RawPlace {
  const p = byRef.get(ref)
  if (!p) throw new Error(`Luật gộp trỏ tới chỗ không có: ${ref}`)
  return p
}

function assertUnique(items: { id: string }[], what: string): void {
  const seen = new Set<string>()
  for (const { id } of items) {
    if (seen.has(id)) throw new Error(`Trùng id ${what}: ${id}`)
    seen.add(id)
  }
}
