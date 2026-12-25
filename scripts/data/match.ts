import type { LatLng } from '../../src/types.ts'

/** Một kết quả của bộ dò địa chỉ, đã bỏ những trường không dùng. */
export interface Hit extends LatLng {
  name: string | null
  house: string | null
  street: string | null
}

export interface GeoMatch extends LatLng {
  /** name: trùng tên. house: trùng số nhà. near: cùng đường, số nhà lệch ít. street: chỗ đó là cả con đường. */
  by: 'name' | 'house' | 'near' | 'street'
  label: string
}

const NEAR_HOUSE_GAP = 16
const MIN_NAME_SCORE = 0.75

export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐð]/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9/ -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface Address {
  house: string
  num: number
  street: string
}

/**
 * "15B/8 Lê Thánh Tôn, Quận 1" -> { house: "15b", num: 15, street: "le thanh ton" }. Null nếu không có số nhà.
 * Bỏ qua phần toà nhà và tầng đứng trước: "Lầu 2, 9 Thái Văn Lung" -> số 9.
 */
export function parseAddress(address: string | null): Address | null {
  for (const part of (address ?? '').split(/[,(]/)) {
    const found = parsePart(part.replace(/[()]/g, ' ').normalize('NFC').trim())
    if (found) return found
  }
  return null
}

function parsePart(part: string): Address | null {
  const m = part.match(/^(?:(?:số|hẻm|lô|nhà)\s+)*((\d+)[a-z]{0,3})(?:[/-]\d*[a-z]*\d*)*(?:\s*bis)?\s+(.+)$/iu)
  if (!m) return null
  const [, house, num, street] = m
  if (!house || !num || !street) return null
  return { house: fold(house), num: Number(num), street: cleanStreet(street) }
}

export function cleanStreet(s: string): string {
  // Bỏ tiền tố trước khi bỏ dấu, nếu không "Phó Đức Chính" sẽ mất chữ "Phó".
  return fold(
    s
      .normalize('NFC')
      .trim()
      .replace(/^(đường|phố|đại lộ|đl)\.?\s+/iu, ''),
  )
}

/** "Đường Vĩnh Khánh, Quận 4" -> "Vĩnh Khánh": chỗ mà bản thân nó là cả con đường. */
export function streetOnly(address: string | null): string | null {
  const m = address?.normalize('NFC').match(/^(?:đường|phố|hẻm \d+)\s+([^,()\d]+?)(?:\s*[,(]|$)/iu)
  return m?.[1] && !/ - | và /.test(m[1]) ? m[1].trim() : null
}

const GENERIC = new Set(
  'quan nha hang ca phe cafe coffee tiem khu du lich the va o tp hcm sai gon saigon ho chi minh thanh pho mon'.split(
    ' ',
  ),
)

/** Độ giống tên từ 0 tới 1, bỏ qua dấu và những từ chung chung như "quán", "cà phê". */
export function nameScore(a: string, b: string): number {
  const tokens = (s: string) => {
    const all = fold(s.replace(/\(.*?\)/g, ' '))
      .split(/[\s/-]+/)
      .filter(Boolean)
    const strong = all.filter((t) => !GENERIC.has(t))
    return new Set(strong.length > 0 ? strong : all)
  }
  const ta = tokens(a)
  const tb = tokens(b)
  let common = 0
  for (const t of ta) if (tb.has(t)) common++
  return (2 * common) / (ta.size + tb.size || 1)
}

/** Kết quả đáng tin nhất theo thứ tự: trùng số nhà, trùng tên, số nhà kế bên. */
export function bestMatch(place: { name: string; address: string | null }, hits: Hit[]): GeoMatch | null {
  const addr = parseAddress(place.address)
  const at = (h: Hit, by: GeoMatch['by']): GeoMatch => ({
    lat: h.lat,
    lng: h.lng,
    by,
    label: [h.name, h.house, h.street].filter(Boolean).join(' · '),
  })

  const onStreet = addr ? hits.filter((h) => h.street && cleanStreet(h.street) === addr.street && h.house) : []
  const same = onStreet.find((h) => fold(h.house ?? '') === addr?.house)
  if (same) return at(same, 'house')

  let best: { h: Hit; s: number } | null = null
  for (const h of hits) {
    if (!h.name) continue
    const s = nameScore(place.name, h.name)
    if (s >= MIN_NAME_SCORE && (!best || s > best.s)) best = { h, s }
  }
  if (best) return at(best.h, 'name')

  if (addr) {
    let near: { h: Hit; gap: number } | null = null
    for (const h of onStreet) {
      const num = Number.parseInt(h.house ?? '', 10)
      const gap = Math.abs(num - addr.num)
      if (Number.isFinite(gap) && gap <= NEAR_HOUSE_GAP && (!near || gap < near.gap)) near = { h, gap }
    }
    if (near) return at(near.h, 'near')
  }
  const street = streetOnly(place.address)
  if (street) {
    const road = hits.find((h) => !h.house && h.name && cleanStreet(h.name) === cleanStreet(street))
    if (road) return at(road, 'street')
  }
  return null
}
