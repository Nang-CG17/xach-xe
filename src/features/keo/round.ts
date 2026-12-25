import { type Ctx, suggest } from '../../engine'
import type { Round } from '../../store/data'
import type { Ask } from '../../types'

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
