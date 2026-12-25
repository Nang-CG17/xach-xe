import type { Keo, Place } from '../types'
import type { Prep } from './context'
import { RAINY } from './score'

/** Điểm chính của kèo trong phố, hoặc điểm dừng đầu của chuyến đi xa. */
export function anchorOf(k: Keo, P: Prep): Place | undefined {
  return P.byId.get(k.kind === 'city' ? k.id.slice(2) : (k.stops[0]?.placeId ?? ''))
}

/** Kèo này có bắt người ta đứng ngoài mưa không. */
export function isWetOutdoor(k: Keo, P: Prep): boolean {
  if (!k.weather || k.weather.rainP < RAINY) return false
  return k.kind !== 'city' || anchorOf(k, P)?.indoor === false
}

function similarity(a: Keo, b: Keo, P: Prep): number {
  let s = 0
  if (anchorOf(a, P)?.cat === anchorOf(b, P)?.cat) s += 16
  const areaA = a.destId ?? anchorOf(a, P)?.area
  if (areaA === (b.destId ?? anchorOf(b, P)?.area)) s += 22
  const ids = new Set(a.stops.map((x) => x.placeId))
  if (b.stops.some((x) => ids.has(x.placeId))) s += 200
  return s
}

/** Chọn n kèo điểm cao mà khác nhau về loại và khu vực. Trời mưa thì kèo đầu phải có mái che nếu còn lựa chọn. */
export function pickDiverse(cands: Keo[], n: number, P: Prep): Keo[] {
  const pool = [...cands]
  const out: Keo[] = []
  while (out.length < n && pool.length > 0) {
    const dry = out.length === 0 ? pool.filter((k) => !isWetOutdoor(k, P)) : []
    const from = dry.length > 0 ? dry : pool
    let best = from[0]
    let bestScore = Number.NEGATIVE_INFINITY
    for (const k of from) {
      const s = k.score - out.reduce((a, o) => a + similarity(o, k, P), 0)
      if (s > bestScore) {
        bestScore = s
        best = k
      }
    }
    if (!best) break
    out.push(best)
    pool.splice(pool.indexOf(best), 1)
  }
  return out
}
