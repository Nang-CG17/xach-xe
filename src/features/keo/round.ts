import { type Ctx, suggest } from '../../engine'
import type { Catalog } from '../../lib/catalog'
import { HOUR } from '../../lib/time'
import type { WeatherData } from '../../lib/weather'
import type { Round, UserData } from '../../store/data'
import type { Ask, Home, Keo, WeatherBrief } from '../../types'

/** Mỗi lượt chỉ được đổi kèo chừng này lần, để ép mình quyết. */
export const REROLLS = 3

type RoundCtx = Omit<Ctx, 'seen'>

/** Mọi thứ bộ gợi ý cần biết về người dùng và kho địa điểm. */
export function roundCtx(
  { places, dests, events }: Catalog,
  { visits, wishlist, hidden }: UserData,
  home: Home,
  weather: WeatherData | null,
  now: number,
): RoundCtx {
  return { places, dests, events, home, weather, visits, wishlist, hidden, now }
}

export function drawRound(ask: Ask, ctx: RoundCtx): Round {
  const keos = suggest(ask, { ...ctx, seen: [] })
  return { ask, keos, seen: keos.map((k) => k.id), left: REROLLS }
}

/** Đổi cả ba kèo. Hết lượt thì giữ nguyên. */
export function reroll(round: Round, ctx: RoundCtx): Round {
  if (round.left <= 0) return round
  const keos = suggest(round.ask, { ...ctx, seen: round.seen }, 3, REROLLS - round.left + 1)
  // Hết kèo mới thì giữ ba kèo đang có và khoá luôn, không để bấm hoài mà chẳng đổi gì.
  if (keos.every((k) => round.seen.includes(k.id))) return { ...round, left: 0 }
  return { ...round, keos, seen: [...new Set([...round.seen, ...keos.map((k) => k.id)])], left: round.left - 1 }
}

/** Khoá vì quanh đây hết kèo mới, chứ chưa dùng đủ lượt đổi. */
export const ranOut = (round: Round): boolean => round.left === 0 && round.seen.length < 3 * (REROLLS + 1)

const HALF_HOUR = HOUR / 2

/** Hỏi lại y như cũ thì mở lại lượt cũ, không cho thêm lượt đổi. */
export function sameAsk(a: Ask, b: Ask): boolean {
  return (
    a.span === b.span &&
    a.who === b.who &&
    a.budget === b.budget &&
    a.text === b.text &&
    [...a.moods].sort().join() === [...b.moods].sort().join() &&
    Math.abs(a.start - b.start) < HALF_HOUR
  )
}

/** Quá giờ xuất phát hơn một tiếng thì lượt này coi như bỏ. */
export const isStale = (round: Round, now: number): boolean => now > round.ask.start + HOUR

/** Lý do để hiện lên thẻ. Dự báo giờ đã khác lúc bốc thì bỏ các lý do nói về thời tiết. */
export function reasonsFor(keo: Keo, weather: WeatherBrief | null): string[] {
  const same = weather !== null && keo.weather !== null && Math.abs(weather.rainP - keo.weather.rainP) <= 15
  return keo.reasons.filter((r) => same || !/mưa|nắng/.test(r))
}

/**
 * Một lý do cho mỗi thẻ thu gọn, chọn cái giúp phân biệt ba kèo với nhau.
 * Trời đẹp thì thẻ nào cũng ghi sẵn ở dòng thời tiết nên không lặp lại.
 */
export function headlines(lists: string[][]): (string | null)[] {
  const all = lists.flat()
  return lists.map((list) => {
    const fresh = list.filter((r) => !r.startsWith('Trời'))
    return fresh.find((r) => all.filter((x) => x === r).length === 1) ?? fresh[0] ?? null
  })
}

/** Lời nhắc chứ không phải điểm cộng, nên không gắn dấu tích xanh. */
export const isCaution = (reason: string): boolean => reason.startsWith('Đường xa')
