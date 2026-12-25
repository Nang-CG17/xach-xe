import { AREAS } from '../../lib/geo'
import { fmtHour } from '../../lib/time'
import type { Cat, Destination, LatLng, Place, Slot, Vibe } from '../../types'

/** Những gì người dùng điền. Chữ để nguyên như đã gõ. */
export interface Draft {
  name: string
  cat: Cat
  /** Tên khu trong AREAS, hoặc "d:<mã vùng>". */
  where: string
  address: string
  indoor: 'in' | 'out' | 'mixed'
  /** Dạng "08:00", rỗng là không biết. */
  open: string
  close: string
  /** Nghìn đồng mỗi người, rỗng là không biết. */
  cost: string
  note: string
  /** Vị trí lấy từ máy, null thì dùng giữa khu. */
  pos: LatLng | null
}

export const EMPTY_DRAFT: Draft = {
  name: '',
  cat: 'cafe',
  where: '',
  address: '',
  indoor: 'in',
  open: '',
  close: '',
  cost: '',
  note: '',
  pos: null,
}

/** Người dùng chỉ chọn loại, còn hợp buổi nào và ở bao lâu thì suy theo loại. */
const USUAL: Record<Cat, { best: Slot[]; dur: number; vibes: Vibe[] }> = {
  cafe: { best: ['sang', 'chieu', 'toi'], dur: 1.5, vibes: ['chill'] },
  food: { best: ['trua', 'toi'], dur: 1, vibes: ['an-uong'] },
  nature: { best: ['sang', 'chieu', 'hoang-hon'], dur: 2, vibes: ['thien-nhien', 'chill'] },
  activity: { best: ['sang', 'chieu'], dur: 2, vibes: ['van-dong'] },
  culture: { best: ['sang', 'chieu'], dur: 1.5, vibes: ['van-hoa'] },
  fun: { best: ['chieu', 'toi'], dur: 2, vibes: ['nao-nhiet'] },
}

/** Những khu trong danh sách mà không thuộc TP.HCM cũ. */
const OUTSIDE = new Set(['Dĩ An', 'Thuận An', 'Thủ Dầu Một', 'Biên Hòa'])

export type Problems = Partial<Record<'name' | 'where' | 'hours', string>>

export function check(d: Draft): Problems {
  const out: Problems = {}
  if (!d.name.trim()) out.name = 'Đặt tên cho chỗ này đã nha.'
  if (!d.where) out.where = 'Chọn khu để mình tính đường.'
  if (Boolean(d.open) !== Boolean(d.close)) out.hours = 'Điền cả giờ mở lẫn giờ đóng, hoặc bỏ trống cả hai.'
  else if (d.open && d.open === d.close) out.hours = 'Giờ mở và giờ đóng đang trùng nhau.'
  return out
}

const hour = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  return h + m / 60
}

/** Null khi khu đã chọn không còn trong danh sách. */
export function toPlace(d: Draft, id: string, dests: ReadonlyMap<string, Destination>): Place | null {
  const dest = d.where.startsWith('d:') ? dests.get(d.where.slice(2)) : undefined
  const area = AREAS.find((a) => a.name === d.where)
  const base = dest ?? area
  if (!base) return null
  // 24:00 không gõ được trên ô giờ, đóng lúc nửa đêm nghĩa là hết ngày.
  const open: Place['open'] = d.open && d.close ? [hour(d.open), hour(d.close) || 24] : null
  const cost = d.cost.trim() ? Number(d.cost) : null
  return {
    id,
    name: d.name.trim(),
    cat: d.cat,
    tags: [],
    area: base.name.replace(/\s*\(.*\)/, ''),
    region: dest?.region ?? (OUTSIDE.has(base.name) ? 'near' : 'hcm'),
    dest: dest?.id ?? null,
    address: d.address.trim() || null,
    lat: (d.pos ?? base).lat,
    lng: (d.pos ?? base).lng,
    desc: '',
    hours: null,
    open,
    ...USUAL[d.cat],
    cost: cost === null ? null : [cost, cost],
    indoor: d.indoor === 'mixed' ? 'mixed' : d.indoor === 'in',
    who: ['solo', 'doi', 'ban', 'gia-dinh'],
    months: null,
    tips: d.note.trim() || null,
    src: null,
    closedDays: null,
    geo: d.pos ? 'exact' : 'approx',
    srcDate: null,
    checkedAt: null,
    closed: null,
    custom: true,
  }
}

export function toDraft(p: Place): Draft {
  const area = AREAS.find((a) => a.name.replace(/\s*\(.*\)/, '') === p.area)
  return {
    name: p.name,
    cat: p.cat,
    where: p.dest ? `d:${p.dest}` : (area?.name ?? ''),
    address: p.address ?? '',
    indoor: p.indoor === 'mixed' ? 'mixed' : p.indoor ? 'in' : 'out',
    open: p.open ? fmtHour(p.open[0]) : '',
    close: p.open ? fmtHour(p.open[1] % 24) : '',
    cost: p.cost ? String(p.cost[0]) : '',
    note: p.tips ?? '',
    pos: p.geo === 'exact' ? { lat: p.lat, lng: p.lng } : null,
  }
}
