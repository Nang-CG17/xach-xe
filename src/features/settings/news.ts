import { parseDay } from '../../engine/context'
import { DAY } from '../../lib/time'
import type { Spot } from '../../store/catalog'
import type { NewsItem } from '../../types'

/** Tin còn đáng đọc: bỏ tin về sự kiện đã qua, vì tin nằm lại tới lần cập nhật sau. */
export const currentNews = (items: NewsItem[], spots: ReadonlyMap<string, Spot>, now: number): NewsItem[] =>
  items.filter(({ id }) => {
    const spot = spots.get(id)
    return !spot || !('end' in spot) || now < parseDay(spot.end) + DAY
  })
