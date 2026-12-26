// Chọn việc cho lượt tuần này: node scripts/weekly/pick.ts
//   Ghi .work/weekly/viec.json: hai cuối tuần tới, sự kiện cần coi lại, 30 chỗ cần soát kèm tình trạng link nguồn.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mentions, open } from '../data/links.ts'
import { loadCatalog, ROOT, readJson } from '../data/load.ts'
import type { Patch } from '../data/patch.ts'
import { LIMITS, pickEvents, pickReview, vnDate, weekends, weeklyFiles } from './rules.ts'

const today = vnDate(Date.now())
const { places, events, destinations } = loadCatalog()
const done = new Set(
  weeklyFiles(readdirSync(join(ROOT, 'data/patches'))).flatMap((f) =>
    Object.keys(readJson<Patch>(`data/patches/${f}`).places ?? {}),
  ),
)

async function sourceOf({ src, name }: { src?: string | null; name: string }): Promise<string> {
  if (!src) return 'chưa có'
  const { verdict, text } = await open(src)
  return verdict === 'ok' && !mentions(text, name) ? 'mở được nhưng không thấy tên' : verdict
}

const review = await Promise.all(
  pickReview(places, done).map(async (p) => {
    const { id, name, cat, area, address, hours, open: openHours, closedDays, cost, tips, src, srcDate, checkedAt } = p
    const now = {
      id,
      name,
      cat,
      area,
      address,
      hours,
      open: openHours,
      closedDays,
      cost,
      tips,
      src,
      srcDate,
      checkedAt,
    }
    return { ...now, link: await sourceOf(p) }
  }),
)
const recheck = await Promise.all(
  pickEvents(events, today).map(async ({ id, name, start, end, sure, hours, address, src, checkedAt }) => {
    return { id, name, start, end, sure, hours, address, src, checkedAt, link: await sourceOf({ src, name }) }
  }),
)
const job = {
  today,
  weekends: weekends(today),
  limits: LIMITS,
  events: recheck,
  review,
  known: {
    events: events.map((e) => `${e.id}: ${e.name}`),
    places: places.map((p) => `${p.id}: ${p.name} (${p.area})`),
    destinations: destinations.map((d) => `${d.id}: ${d.name}`),
  },
}
mkdirSync(join(ROOT, '.work/weekly'), { recursive: true })
writeFileSync(join(ROOT, '.work/weekly/viec.json'), `${JSON.stringify(job, null, 1)}\n`)

console.log(`Hôm nay ${today}. Cuối tuần: ${job.weekends.map((w) => w.join(' và ')).join('; ')}.`)
console.log(`Coi lại ${recheck.length} sự kiện, soát ${review.length} chỗ. Chi tiết: .work/weekly/viec.json`)
for (const x of [...recheck, ...review]) if (x.link !== 'ok') console.log(`- ${x.id}: nguồn ${x.link}`)
