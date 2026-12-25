// Mở thử mọi link nguồn: node scripts/data/links.ts
//   Báo link chết, và link sống mà trang không nhắc tới tên địa điểm (cần người đọc lại, không phải chắc chắn sai).

import { loadCatalog } from './load.ts'
import { fold } from './match.ts'

const PARALLEL = 28
const TIMEOUT_MS = 15_000
/** Chữ quá chung, có mặt trong bài nào cũng vậy. */
const COMMON = new Set(
  'quan cafe ca phe coffee nha hang khu du lich cong vien cho duong pho bao tang chua sai gon tphcm va the house am thuc nui ho bien suoi thac dao vuon lang'.split(
    ' ',
  ),
)

export type Verdict = 'ok' | 'không thấy tên' | 'chặn máy đọc' | 'chết' | 'không mở được'

export function mentions(text: string, name: string): boolean {
  const page = ` ${fold(text)} `
  const words = fold(name.replace(/\(.*?\)/g, ' '))
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !COMMON.has(w))
  if (words.length === 0) return page.includes(fold(name))
  const hit = words.filter((w) => page.includes(w)).length
  return hit / words.length >= 0.6
}

export async function open(url: string): Promise<{ verdict: Verdict; text: string }> {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; xach-xe-data-check)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if ([401, 403, 429, 503].includes(res.status)) return { verdict: 'chặn máy đọc', text: '' }
    if (!res.ok) return { verdict: 'chết', text: `${res.status}` }
    return {
      verdict: 'ok',
      text: (await res.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '),
    }
  } catch (e) {
    return { verdict: 'không mở được', text: e instanceof Error ? e.message : String(e) }
  }
}

if (import.meta.main) {
  const { places, events } = loadCatalog()
  const items = [...places, ...events].filter((x) => x.src)
  const pages = new Map<string, { verdict: Verdict; text: string }>()
  const queue = [...new Set(items.flatMap((x) => x.src ?? []))]
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let url = queue.pop(); url; url = queue.pop()) pages.set(url, await open(url))
    }),
  )
  const tally: Record<string, string[]> = {}
  for (const x of items) {
    const page = x.src ? pages.get(x.src) : undefined
    if (!page) continue
    const verdict: Verdict = page.verdict === 'ok' && !mentions(page.text, x.name) ? 'không thấy tên' : page.verdict
    tally[verdict] ??= []
    tally[verdict].push(`${x.id} | ${x.src}${page.verdict === 'ok' ? '' : ` | ${page.text}`}`)
  }
  for (const [verdict, list] of Object.entries(tally)) {
    console.log(`\n${verdict.toUpperCase()}: ${list.length}`)
    if (verdict !== 'ok') console.log(list.join('\n'))
  }
}
