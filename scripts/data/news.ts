import type { NewsWeek } from '../../src/types.ts'
import type { Catalog, Patch } from './patch.ts'

const KEEP = 4
const MAX_TEXT = 140

/** Gom mục "Mới tuần này" từ các file vá, mới nhất trước, chỉ giữ vài lần gần đây. */
export function newsOf(patches: Pick<Patch, 'date' | 'news'>[]): NewsWeek[] {
  const byDate = new Map<string, NewsWeek>()
  for (const { date, news } of patches) {
    if (!news || news.length === 0) continue
    const week = byDate.get(date) ?? { date, items: [] }
    // Chạy hai lượt một ngày thì cùng một chỗ có thể có hai tin: tin sau thay tin trước.
    const again = new Set(news.map((n) => n.id))
    week.items = [...week.items.filter((n) => !again.has(n.id)), ...news]
    byDate.set(date, week)
  }
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, KEEP)
}

export function checkNews(weeks: NewsWeek[], c: Catalog): string[] {
  const spots = new Map([...c.places, ...c.events].map((x) => [x.id, x]))
  return weeks.flatMap(({ date, items }) =>
    items.flatMap(({ id, kind, text }) => {
      const at = `tin ${date} ${id}`
      const spot = spots.get(id)
      if (!spot) return [`${at}: không có chỗ hay sự kiện này`]
      const out: string[] = []
      if (!['new', 'event', 'closed', 'changed'].includes(kind)) out.push(`${at}: loại lạ "${kind}"`)
      if (!text.trim() || text.length > MAX_TEXT) out.push(`${at}: lời phải có và tối đa ${MAX_TEXT} chữ`)
      if (kind === 'closed' && !('closed' in spot && spot.closed)) out.push(`${at}: báo đóng cửa mà dữ liệu chưa ghi`)
      return out
    }),
  )
}
