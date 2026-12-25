import { eventAsPlace, parseDay } from '../../engine/context'
import { HCM_CENTER, roadKm } from '../../lib/geo'
import { openState } from '../../lib/hours'
import { searcher } from '../../lib/search'
import { DAY } from '../../lib/time'
import type { Spot } from '../../store/catalog'
import type { Cat, Home, Place, PlaceEvent } from '../../types'

export type Range = 'any' | '5' | '10' | 'hcm' | 'near' | 'far'
export type Mine = 'all' | 'wish' | 'custom' | 'hidden'

export interface Filter {
  text: string
  cats: Cat[]
  /** Tên khu vực hoặc mã vùng dạng "d:vung-tau", rỗng là mọi nơi. */
  area: string
  range: Range
  indoor: 'any' | 'in' | 'out'
  openNow: boolean
  mine: Mine
}

export const NO_FILTER: Filter = {
  text: '',
  cats: [],
  area: '',
  range: 'any',
  indoor: 'any',
  openNow: false,
  mine: 'all',
}

/** Số điều kiện đang bật, không tính ô tìm. */
export const countFilters = (f: Filter): number =>
  f.cats.length +
  [f.area !== '', f.range !== 'any', f.indoor !== 'any', f.openNow, f.mine !== 'all'].filter(Boolean).length

export interface Item {
  place: Place
  event: PlaceEvent | null
  km: number
}

interface Personal {
  home: Home | null
  wishlist: string[]
  hidden: string[]
}

export const isEvent = (s: Spot): s is PlaceEvent => 'start' in s
export const asPlace = (s: Spot): Place => (isEvent(s) ? eventAsPlace(s) : s)

/** Đang mở và còn ít nhất 45 phút nữa mới đóng. Không rõ giờ thì không dám nói là đang mở. */
export const isOpenNow = (p: Place, now: number): boolean => ['open', 'all-day'].includes(openState(p, now).state)

const isRunning = (e: PlaceEvent, now: number) => parseDay(e.start) <= now && now < parseDay(e.end) + DAY

function inRange(p: Place, km: number, range: Range): boolean {
  if (range === 'any') return true
  if (range === '5' || range === '10') return p.region === 'hcm' && km <= Number(range)
  return p.region === range
}

/** Lọc và xếp thứ tự: đang gõ tìm thì khớp nhất đứng trước, không thì gần nhất đứng trước. */
export function explore(spots: Iterable<Spot>, f: Filter, me: Personal, now: number): Item[] {
  const find = searcher(f.text)
  const [wish, hidden] = [new Set(me.wishlist), new Set(me.hidden)]
  const out: (Item & { score: number })[] = []
  for (const spot of spots) {
    const event = isEvent(spot) ? spot : null
    const p = asPlace(spot)
    if (event && parseDay(event.end) + DAY <= now) continue
    if (p.closed || (f.mine === 'hidden') !== hidden.has(p.id)) continue
    if (f.mine === 'wish' && !wish.has(p.id)) continue
    if (f.mine === 'custom' && !p.custom) continue
    if (f.cats.length > 0 && !f.cats.includes(p.cat)) continue
    if (f.area.startsWith('d:') ? p.dest !== f.area.slice(2) : f.area && p.area !== f.area) continue
    if (f.indoor !== 'any' && p.indoor !== 'mixed' && p.indoor !== (f.indoor === 'in')) continue
    const km = roadKm(me.home ?? HCM_CENTER, p)
    if (!inRange(p, km, f.range)) continue
    if (f.openNow && !(isOpenNow(p, now) && (!event || isRunning(event, now)))) continue
    const score = find ? find(p) : 0
    if (score === null) continue
    out.push({ place: p, event, km, score })
  }
  return out.sort((a, b) => b.score - a.score || a.km - b.km)
}
