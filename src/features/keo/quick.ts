import { dayOptions, hourOf, type PartOfDay, resolveStart, startOfDay } from '../../lib/time'
import type { Ask, Span, Who } from '../../types'

/** Những gì người dùng chọn trên màn hình chọn nhanh. */
export interface Quick extends Omit<Ask, 'start'> {
  /** 'now', 'morning' (sáng nay), 'tonight', hoặc 'd:<đầu ngày, epoch ms>'. */
  when: string
  /** Buổi, chỉ dùng khi chọn một ngày khác và đi trong phố. */
  part: Exclude<PartOfDay, 'now'>
}

export interface WhenOption {
  value: string
  label: string
  sub?: string
}

const isLong = (span: Span) => span === 'day' || span === 'overnight'

/** Các lựa chọn "đi lúc nào" còn hợp lý vào giờ này. Luôn có ít nhất một. */
export function whenOptions(span: Span, now: number): WhenOption[] {
  const today = startOfDay(now)
  const days = dayOptions(now).map(({ dayMs, label, sub }) => ({ value: `d:${dayMs}`, label, sub }))
  const later = days.filter((d) => d.value !== `d:${today}`)
  const h = hourOf(now)
  // Đi xa thì phải xuất phát sớm, quá 9 giờ là lỡ hôm nay.
  if (isLong(span)) return h < 9 ? days : later
  return [
    { value: 'now', label: 'Bây giờ' },
    ...(h < 7 ? [{ value: 'morning', label: 'Sáng nay' }] : []),
    ...(h < 18 ? [{ value: 'tonight', label: 'Tối nay' }] : []),
    ...later,
  ]
}

/** Lựa chọn đang có hiệu lực. Đổi thời lượng làm lựa chọn cũ hết hợp thì lấy cái đầu tiên. */
export function pickedWhen(q: Quick, now: number): string {
  const options = whenOptions(q.span, now)
  return (options.find((o) => o.value === q.when) ?? options[0])?.value ?? 'now'
}

export const needsPart = (q: Quick, now: number): boolean => !isLong(q.span) && pickedWhen(q, now).startsWith('d:')

/** Mặc định: nhớ thời lượng và đi với ai của lần trước, khuya quá thì gợi ý buổi sáng gần nhất. */
export function initialQuick(now: number, last: { span: Span; who: Who } | null): Quick {
  const span = last?.span ?? 'half'
  const h = hourOf(now)
  const tomorrow = whenOptions(span, now).find((o) => o.value.startsWith('d:'))?.value ?? 'now'
  const when = h < 5 ? 'morning' : h >= 21.5 ? tomorrow : 'now'
  return { span, when, part: 'morning', who: last?.who ?? 'doi', moods: [], budget: null, text: '' }
}

/** Quay lại sửa lựa chọn: điền sẵn đúng những gì đã chọn, kể cả giờ đi. */
export function resumeQuick(now: number, last: Ask): Quick {
  const { start, ...rest } = last
  let best: Quick = { ...rest, when: 'now', part: 'morning' }
  let gap = Number.POSITIVE_INFINITY
  for (const { value } of whenOptions(last.span, now)) {
    for (const part of ['morning', 'afternoon', 'evening'] as const) {
      const q = { ...rest, when: value, part }
      const d = Math.abs(toAsk(q, now).start - start)
      if (d < gap) [best, gap] = [q, d]
    }
  }
  return best
}

export function toAsk(q: Quick, now: number): Ask {
  const when = pickedWhen(q, now)
  const [day, part]: [number, PartOfDay] =
    when === 'now'
      ? [now, 'now']
      : when === 'morning'
        ? [now, 'morning']
        : when === 'tonight'
          ? [now, 'evening']
          : [Number(when.slice(2)), q.part]
  const { span, who, moods, budget, text } = q
  return { span, start: resolveStart(day, part, span, now), who, moods, budget, text: text.trim() }
}
