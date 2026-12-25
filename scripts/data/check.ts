import type { Destination, Place, PlaceEvent } from '../../src/types.ts'
import { type Boundaries, kmOutsideArea } from './areas.ts'
import type { Catalog } from './patch.ts'

const CATS = ['cafe', 'food', 'nature', 'activity', 'culture', 'fun']
const VIBES =
  'chill lang-man van-dong kham-pha an-uong song-ao yen-tinh nao-nhiet thien-nhien van-hoa mao-hiem ngam-canh'.split(
    ' ',
  )
const WHO = ['solo', 'doi', 'ban', 'gia-dinh']
const SLOTS = ['sang-som', 'sang', 'trua', 'chieu', 'hoang-hon', 'toi', 'khuya']
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DATE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const SRC_DATE = /^20\d\d(-(0[1-9]|1[0-2]))?$/
const LEAKS = /\bnull\b|undefined|NaN|\[object/
const PHONE = /(?<!\d)(?:(?:\+84|0)[ .]?\d{2,3}[ .]?\d{3}[ .]?\d{2,4}|1[89]00[ .]?\d{3,4}(?:[ .]?\d{2,4})?)(?!\d)/

/** Lệch bao nhiêu km khỏi ranh giới thì coi là sai chỗ. Vùng biển đảo nới hơn vì đường bờ trong bản đồ đã rút gọn. */
const MAX_KM_OUTSIDE = { hcm: 0.3, near: 1, far: 1.5 }
const MAX_KM_FROM_DEST = 65
const MIN_PLACES_PER_DEST = 4
/** Vùng chưa đạt mức tối thiểu và lý do. In ra trong data/BAO-CAO.md. Bù đủ rồi thì phải xoá dòng này. */
export const KNOWN_GAPS: Record<string, { few?: string; noFood?: string }> = {
  'ho-dau-tieng': {
    noFood:
      'chưa quán nào có nguồn từ năm 2025, bản đồ OpenStreetMap chỉ có danh sách nhập từ nhiều năm trước. Nhớ ăn ở thị trấn Dầu Tiếng hoặc mang theo',
  },
  'ta-dung': { few: 'chỉ tìm được ba chỗ đủ nguồn: điểm ngắm hồ, bến thuyền và nhà hàng Topview' },
}
/** Loại dễ đóng cửa nhất, bắt buộc có nguồn từ năm này trở đi. */
const BUSINESS = ['cafe', 'food', 'activity']
const FRESH_YEAR = 2025

export interface CheckOptions {
  /** Tiêu chí nghiệm thu giai đoạn 1: đủ chỗ mỗi vùng, nguồn đủ mới. */
  strict: boolean
}

function subset(values: unknown, allowed: string[], min = 0): boolean {
  return Array.isArray(values) && values.length >= min && values.every((v) => allowed.includes(v))
}

function isHour(v: unknown): boolean {
  return typeof v === 'number' && v >= 0 && v <= 24
}

type Common = Omit<PlaceEvent, 'start' | 'end' | 'placeId' | 'sure'>

function checkCommon(p: Common, destIds: Set<string>, boundaries: Boundaries): string[] {
  const bad: string[] = []
  const need = (ok: boolean, what: string) => {
    if (!ok) bad.push(what)
  }
  need(SLUG.test(p.id), 'id không phải slug')
  need(typeof p.name === 'string' && p.name.trim().length > 1, 'thiếu tên')
  need(typeof p.desc === 'string' && p.desc.length >= 20, 'thiếu mô tả')
  need(CATS.includes(p.cat), `cat lạ: ${p.cat}`)
  need(['hcm', 'near', 'far'].includes(p.region), `region lạ: ${p.region}`)
  need(Array.isArray(p.tags) && p.tags.length >= 1 && p.tags.length <= 5, 'tags phải có 1-5 từ')
  need(subset(p.vibes, VIBES, 1), 'vibes sai')
  need(subset(p.who, WHO, 1), 'who sai')
  need(p.indoor === true || p.indoor === false || p.indoor === 'mixed', 'indoor sai')
  need(typeof p.dur === 'number' && p.dur > 0 && p.dur <= 12, 'dur sai')
  need(p.address === null || (typeof p.address === 'string' && p.address.length > 2), 'address sai')
  need(p.hours === null || (typeof p.hours === 'string' && p.hours.length > 2), 'hours sai')
  need(p.tips === null || (typeof p.tips === 'string' && p.tips.length > 5), 'tips sai')
  need(p.open === null || (Array.isArray(p.open) && p.open.length === 2 && p.open.every(isHour)), 'open sai')
  need(p.open === null || p.open[0] !== p.open[1], 'open mở và đóng cùng giờ')
  need(p.open === null || p.hours !== null, 'có open mà không có hours')
  need(
    p.cost === null || (Array.isArray(p.cost) && p.cost.length === 2 && p.cost[0] >= 0 && p.cost[0] <= p.cost[1]),
    'cost sai',
  )
  need(p.cost === null || p.cost[1] <= 10_000, 'cost quá lớn, phải tính bằng nghìn đồng')
  need(typeof p.src === 'string' && /^https?:\/\/\S+$/.test(p.src), 'src phải là một URL')
  need(p.checkedAt === null || DATE.test(p.checkedAt), 'checkedAt sai')
  need(p.region === 'hcm' ? p.dest === null : p.dest !== null && destIds.has(p.dest), `dest không hợp lệ: ${p.dest}`)

  const text = [p.name, p.desc, p.tips, p.hours, p.address].filter(Boolean).join(' | ')
  need(!LEAKS.test(text), 'chữ có null, undefined hoặc NaN')
  need(!PHONE.test(text), 'chữ có số điện thoại')

  const km = kmOutsideArea(p, p.area, boundaries)
  if (km === null) bad.push(`không có ranh giới cho khu vực "${p.area}"`)
  else if (km > MAX_KM_OUTSIDE[p.region]) bad.push(`toạ độ nằm ngoài ${p.area} ${km.toFixed(1)} km`)
  return bad
}

function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const kx = Math.cos((a.lat * Math.PI) / 180)
  return 111.2 * Math.hypot(a.lat - b.lat, (a.lng - b.lng) * kx)
}

function checkPlace(p: Place, dests: Map<string, Destination>, opt: CheckOptions): string[] {
  const bad: string[] = []
  if (!subset(p.best, SLOTS, 1)) bad.push('best sai')
  if (p.months && !p.months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)) bad.push('months sai')
  if (p.closedDays && !p.closedDays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) bad.push('closedDays sai')
  if (p.closedDays && p.closedDays.length >= 7) bad.push('closedDays nghỉ cả tuần')
  if (p.geo !== 'exact' && p.geo !== 'approx') bad.push('geo sai')
  if (p.srcDate !== null && !SRC_DATE.test(p.srcDate)) bad.push(`srcDate sai: ${p.srcDate}`)
  if (p.closed !== null && !DATE.test(p.closed)) bad.push('closed phải là ngày')
  const d = p.dest ? dests.get(p.dest) : undefined
  if (d && kmBetween(p, d) > MAX_KM_FROM_DEST) bad.push(`cách tâm vùng ${d.name} ${kmBetween(p, d).toFixed(0)} km`)
  if (d && d.region !== p.region) bad.push(`region khác vùng đến ${d.id}`)
  if (opt.strict && p.closed === null) {
    if (p.checkedAt === null) bad.push('chưa xác minh lần nào')
    if (BUSINESS.includes(p.cat) && Number(p.srcDate?.slice(0, 4) ?? 0) < FRESH_YEAR) {
      bad.push(`cơ sở kinh doanh thiếu nguồn từ ${FRESH_YEAR}`)
    }
  }
  return bad
}

function checkDestination(d: Destination, places: Place[], opt: CheckOptions): string[] {
  const bad: string[] = []
  if (!SLUG.test(d.id)) bad.push('id không phải slug')
  if (!['moto', 'boat', 'transit'].includes(d.access)) bad.push('access sai')
  if (!(d.km > 0 && d.rideH > 0)) bad.push('km hoặc rideH sai')
  if (!d.motoNote) bad.push('thiếu motoNote')
  else if (LEAKS.test(d.motoNote)) bad.push('motoNote có null, undefined hoặc NaN')
  if (d.region === 'far' && !d.stayNote) bad.push('vùng qua đêm thiếu stayNote')
  if (opt.strict) {
    const open = places.filter((p) => p.dest === d.id && p.closed === null)
    const gap = KNOWN_GAPS[d.id]
    const few = open.length < MIN_PLACES_PER_DEST
    const noFood = !open.some((p) => p.cat === 'food')
    if (few && !gap?.few) bad.push(`chỉ có ${open.length} chỗ`)
    if (noFood && !gap?.noFood) bad.push('không có chỗ ăn')
    if ((gap?.few && !few) || (gap?.noFood && !noFood)) bad.push('đã bù đủ, xoá dòng trong KNOWN_GAPS')
    if (d.motoSrc.length === 0 && !d.motoNote?.toLowerCase().includes('chưa xác nhận')) {
      bad.push('motoNote không có nguồn mà cũng không ghi "chưa xác nhận"')
    }
  }
  return bad
}

function checkEvent(e: PlaceEvent, placeIds: Set<string>): string[] {
  const bad: string[] = []
  if (!DATE.test(e.start) || !DATE.test(e.end)) bad.push('ngày sai định dạng')
  else if (e.start > e.end) bad.push('ngày cuối trước ngày đầu')
  if (e.placeId !== null && !placeIds.has(e.placeId)) bad.push(`placeId không có: ${e.placeId}`)
  if (typeof e.sure !== 'boolean') bad.push('sure sai')
  return bad
}

/** Kiểm tra cả kho. Trả về danh sách lỗi, rỗng là đạt. */
export function checkCatalog(c: Catalog, boundaries: Boundaries, opt: CheckOptions): string[] {
  const problems: string[] = []
  const add = (id: string, list: string[]) => problems.push(...list.map((x) => `${id}: ${x}`))
  const dests = new Map(c.destinations.map((d) => [d.id, d]))
  const destIds = new Set(dests.keys())
  const placeIds = new Set(c.places.map((p) => p.id))

  const seen = new Set<string>()
  for (const { id } of [...c.places, ...c.events]) {
    if (seen.has(id)) problems.push(`${id}: trùng id`)
    seen.add(id)
  }
  if (destIds.size !== c.destinations.length) problems.push('trùng id vùng đến')

  for (const p of c.places) add(p.id, [...checkCommon(p, destIds, boundaries), ...checkPlace(p, dests, opt)])
  for (const d of c.destinations) add(d.id, checkDestination(d, c.places, opt))
  for (const e of c.events) add(e.id, [...checkCommon(e, destIds, boundaries), ...checkEvent(e, placeIds)])
  return problems
}
