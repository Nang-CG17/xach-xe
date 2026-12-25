import { hashString, mulberry32 } from '../lib/geo'
import { fold, parseQuery, type QueryHints } from '../lib/query'
import { DAY, HOUR, startOfDay } from '../lib/time'
import type { WeatherData } from '../lib/weather'
import type { Ask, Destination, Home, Place, PlaceEvent, Visit } from '../types'

export interface Ctx {
  places: Place[]
  dests: Destination[]
  events: PlaceEvent[]
  home: Home
  weather: WeatherData | null
  visits: Visit[]
  wishlist: string[]
  hidden: string[]
  /** Mã các kèo đã hiện trong lượt này, để đổi kèo ra cái mới. */
  seen: string[]
  now: number
}

/** Khoảng thời gian một sự kiện diễn ra, epoch ms. */
export interface EventWindow {
  from: number
  to: number
  end: string
}

export interface VisitSummary {
  lastAt: number
  lastRating: number
}

export interface Prep {
  ctx: Ctx
  byId: Map<string, Place>
  byDest: Map<string, Place[]>
  city: Place[]
  visited: Map<string, VisitSummary>
  wish: Set<string>
  seen: Set<string>
  events: Map<string, EventWindow>
  /** Chỗ bắt buộc phải có trong kèo, khi người dùng bấm "bốc kèo quanh chỗ này". */
  must: Set<string>
  q: QueryHints
  /** Câu người dùng gõ, đã bỏ dấu. */
  text: string
  rng: () => number
}

/** Ngày YYYY-MM-DD theo giờ máy thành đầu ngày, epoch ms. */
export function parseDay(day: string): number {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

/** Sự kiện được bốc như một địa điểm bình thường, chỉ khác là có ngày. */
export function eventAsPlace(e: PlaceEvent): Place {
  const { start: _start, end: _end, placeId: _placeId, sure: _sure, ...place } = e
  return { ...place, best: [], months: null, closedDays: null, geo: 'approx', srcDate: null, closed: null }
}

function activeEvents(events: PlaceEvent[], start: number): PlaceEvent[] {
  const first = startOfDay(start)
  // Kèo qua đêm kéo sang ngày hôm sau.
  const last = first + 2 * DAY - 1
  return events.filter((e) => parseDay(e.start) <= last && parseDay(e.end) + DAY > first)
}

export function prepare(ctx: Ctx, ask: Ask, salt: number): Prep {
  const hidden = new Set(ctx.hidden)
  const events = new Map<string, EventWindow>()
  const running = activeEvents(ctx.events, ask.start)
  // Chỗ đang có sự kiện thì chỉ hiện sự kiện, không hiện hai lần cùng một nơi.
  const replaced = new Set(running.map((e) => e.placeId))
  const pool = ctx.places.filter((p) => !replaced.has(p.id))
  for (const e of running) {
    if (e.placeId && hidden.has(e.placeId)) continue
    events.set(e.id, { from: parseDay(e.start), to: parseDay(e.end) + DAY, end: e.end })
    pool.push(eventAsPlace(e))
  }

  const byId = new Map<string, Place>()
  const byDest = new Map<string, Place[]>()
  const city: Place[] = []
  for (const p of ctx.places) byId.set(p.id, p)
  for (const p of pool) {
    byId.set(p.id, p)
    if (hidden.has(p.id) || p.closed) continue
    if (p.dest) {
      const list = byDest.get(p.dest)
      if (list) list.push(p)
      else byDest.set(p.dest, [p])
    } else {
      city.push(p)
    }
  }

  const visited = new Map<string, VisitSummary>()
  for (const v of ctx.visits) {
    const cur = visited.get(v.placeId)
    if (!cur || v.at > cur.lastAt) visited.set(v.placeId, { lastAt: v.at, lastRating: v.rating })
  }

  const seed = [ask.span, Math.floor(ask.start / HOUR), ask.who, ask.moods.join(','), ask.text, salt].join('|')
  return {
    ctx,
    byId,
    byDest,
    city,
    visited,
    wish: new Set(ctx.wishlist),
    seen: new Set(ctx.seen),
    events,
    must: new Set(),
    q: parseQuery(ask.text),
    text: fold(ask.text),
    rng: mulberry32(hashString(seed)),
  }
}
