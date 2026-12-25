import { type Ctx, suggest } from '../../engine'
import { HOUR } from '../../lib/time'
import type { Round } from '../../store/data'
import type { Ask, Keo, WeatherBrief } from '../../types'

/** Mỗi lượt chỉ được đổi kèo chừng này lần, để ép mình quyết. */
export const REROLLS = 3

type RoundCtx = Omit<Ctx, 'seen'>

export function drawRound(ask: Ask, ctx: RoundCtx): Round {
  const keos = suggest(ask, { ...ctx, seen: [] })
  return { ask, keos, seen: keos.map((k) => k.id), left: REROLLS }
}

/** Đổi cả ba kèo. Hết lượt thì giữ nguyên. */
export function reroll(round: Round, ctx: RoundCtx): Round {
  if (round.left <= 0) return round
  const keos = suggest(round.ask, { ...ctx, seen: round.seen }, 3, REROLLS - round.left + 1)
  return { ...round, keos, seen: [...new Set([...round.seen, ...keos.map((k) => k.id)])], left: round.left - 1 }
}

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
