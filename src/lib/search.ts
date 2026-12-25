import type { Place } from '../types'
import { fold, haystack, parseQuery, queryScore } from './query'

const words = (s: string): string => ` ${s.replace(/[^a-z0-9]+/g, ' ').trim()} `

const wordCache = new WeakMap<Place, { name: string; all: string }>()

function wordsOf(p: Place) {
  let w = wordCache.get(p)
  if (!w) {
    w = { name: words(fold(p.name)), all: words(haystack(p)) }
    wordCache.set(p, w)
  }
  return w
}

const DISTRICT = /\b(?:quan|q)\s*(\d{1,2})\b/

/**
 * Chỗ này khớp với câu tìm tới đâu, null là không khớp. Hiểu được hai kiểu gõ:
 * tên hoặc từ có trong mô tả ("banh xeo"), và ý muốn ("ca phe yen tinh", "tron nang quan 3").
 * Từ gõ dở vẫn khớp vì so từ đầu mỗi từ.
 */
export function searcher(text: string): ((p: Place) => number | null) | null {
  const q = words(fold(text)).trim()
  if (!q) return null
  const district = q.match(DISTRICT)
  const area = district ? `quan ${district[1]}` : null
  const tokens = q.replace(DISTRICT, ' ').split(' ').filter(Boolean)
  const hints = parseQuery(text)
  const wanted = hints.cats.length + hints.vibes.length + hints.slots.length > 0 || hints.indoor !== null
  const budget = hints.budget

  const suits = (p: Place): boolean =>
    (hints.cats.length === 0 || hints.cats.includes(p.cat)) &&
    (hints.vibes.length === 0 || hints.vibes.some((v) => p.vibes.includes(v))) &&
    (hints.slots.length === 0 || hints.slots.some((s) => p.best.includes(s))) &&
    (hints.indoor === null || p.indoor === 'mixed' || p.indoor === hints.indoor) &&
    (budget === null || (p.cost !== null && p.cost[0] <= budget))

  return (p) => {
    if (area && fold(p.area) !== area) return null
    const { name, all } = wordsOf(p)
    const has = (hay: string, t: string) => hay.includes(` ${t}`)
    // "cho mình kiếm bánh xèo": bỏ từ đệm đi rồi so phần còn lại.
    const loose = !wanted && budget === null && hints.tokens.length > 0 && hints.tokens.every((t) => has(all, t))
    const literal = loose || tokens.every((t) => has(all, t))
    // Có ý muốn thì những từ còn lại (đã bỏ từ đệm và từ nằm trong ý muốn) vẫn phải có trong mô tả.
    const meaning = (wanted || budget !== null) && suits(p) && hints.plain.every((t) => has(all, t))
    if (!literal && !meaning) return null
    let s = queryScore(p, hints)
    if (tokens.length > 0 && has(name, tokens.join(' '))) s += 200
    else if (tokens.length > 0 && tokens.every((t) => has(name, t))) s += 120
    // Chỉ nhắc tới trong mô tả mà không đúng loại đang tìm thì đứng sau.
    else if (literal && suits(p)) s += 40
    else if (literal) s -= 40
    return s
  }
}
