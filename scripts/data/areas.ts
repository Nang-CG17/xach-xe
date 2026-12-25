import type { LatLng } from '../../src/types.ts'
import { fold } from './match.ts'

/** Tên quen gọi -> các đơn vị cấp huyện cũ (bản đồ năm 2020). Tên không có ở đây thì chính nó là tên đơn vị. */
export const AREA_ALIASES: Record<string, string[]> = {
  'Thủ Đức': ['Thu Duc', 'Quan 2', 'Quan 9'],
  'Long Hải': ['Long Dien', 'Dat Do'],
  'Phước Hải': ['Dat Do', 'Long Dien'],
  'Hồ Tràm': ['Xuyen Moc'],
  'Hồ Cốc': ['Xuyen Moc'],
  'Bình Châu': ['Xuyen Moc'],
  'Bà Rịa': ['Ba Ria', 'Tan Thanh'],
  'Phú Mỹ': ['Tan Thanh'],
  'Long Sơn': ['Vung Tau'],
  'Tây Ninh': ['Tay Ninh', 'Hoa Thanh', 'Duong Minh Chau'],
  'Dầu Tiếng': ['Dau Tieng', 'Duong Minh Chau'],
  'Mỹ Tho': ['My Tho', 'Chau Thanh'],
  'Gò Công': ['Go Cong', 'Go Cong Dong', 'Go Cong Tay'],
  'Mộc Hóa': ['Moc Hoa', 'Kien Tuong'],
  'Cai Lậy': ['Huyen Cai Lay', 'Thi Xa Cai Lay', 'Cai Lay'],
  'Bảo Lộc': ['Bao Loc', 'Bao Lam'],
  'Tà Đùng': ['Dak Glong'],
  // Trùng tên với quận Tân Phú của TP.HCM.
  'Tân Phú (Đồng Nai)': ['Tan Phu', 'Dinh Quan'],
  'Mũi Né': ['Phan Thiet', 'Bac Binh'],
  'Phan Rang': ['Phan Rang-Thap Cham'],
  'Cần Thơ': ['Ninh Kieu', 'Binh Thuy', 'Cai Rang', 'O Mon', 'Phong Dien'],
  'TP. Cao Lãnh': ['Thi xa Cao Lanh'],
  'TP. Bến Tre': ['Ben Tre', 'Thanh Pho Ben Tre'],
  'Nam Du': ['Kien Hai'],
  'Hòn Sơn': ['Kien Hai'],
  'Cao Lãnh': ['Huyen Cao Lanh', 'Thanh Pho Cao Lanh', 'Cao Lanh'],
}

export type Ring = [number, number][]
/** Tên đơn vị (không dấu) -> các đa giác, mỗi đa giác là vòng ngoài và các lỗ, toạ độ [lng, lat]. */
export type Boundaries = Record<string, Ring[][]>

export function unitsOf(area: string): string[] {
  return (AREA_ALIASES[area] ?? [area]).map(fold)
}

function inRing([x, y]: [number, number], ring: Ring): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]
    const b = ring[j]
    if (!a || !b) continue
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}

const KM_PER_DEG = 111.2

function kmToRing(p: LatLng, ring: Ring): number {
  const kx = KM_PER_DEG * Math.cos((p.lat * Math.PI) / 180)
  let best = Number.POSITIVE_INFINITY
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1]
    const b = ring[i]
    if (!a || !b) continue
    const ax = (a[0] - p.lng) * kx
    const ay = (a[1] - p.lat) * KM_PER_DEG
    const dx = (b[0] - a[0]) * kx
    const dy = (b[1] - a[1]) * KM_PER_DEG
    const len = dx * dx + dy * dy
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len))
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return best
}

/** Khoảng cách (km) từ một điểm tới khu vực, 0 nếu nằm trong. Null nếu không có ranh giới của khu vực đó. */
export function kmOutsideArea(p: LatLng, area: string, boundaries: Boundaries): number | null {
  const polygons = unitsOf(area).flatMap((u) => boundaries[u] ?? [])
  if (polygons.length === 0) return null
  let best = Number.POSITIVE_INFINITY
  for (const rings of polygons) {
    const [outer, ...holes] = rings
    if (!outer) continue
    if (inRing([p.lng, p.lat], outer) && !holes.some((h) => inRing([p.lng, p.lat], h))) return 0
    for (const r of rings) best = Math.min(best, kmToRing(p, r))
  }
  return best
}
