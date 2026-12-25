// Dựng public/data/*.json từ dữ liệu thô, luật gộp, các file vá và toạ độ.
//   node scripts/data/build.ts           dựng lại rồi kiểm tra
//   node scripts/data/build.ts --check   không ghi; hỏng nếu file đang có khác bản dựng lại (dùng trong CI)
//   thêm --loose để bỏ qua tiêu chí nghiệm thu khi dữ liệu còn đang làm dở
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DataFile } from '../../src/types.ts'
import type { Boundaries } from './areas.ts'
import { checkCatalog } from './check.ts'
import { loadCatalog, loadPatches, ROOT, readJson } from './load.ts'
import { checkNews, newsOf } from './news.ts'
import { writeReport } from './report.ts'

const args = process.argv.slice(2)
const catalog = loadCatalog()
const news = newsOf(loadPatches())
const problems = [
  ...checkCatalog(catalog, readJson<Boundaries>('data/boundaries.json'), { strict: !args.includes('--loose') }),
  ...checkNews(news, catalog),
]
if (problems.length > 0) {
  console.error(`Dữ liệu có ${problems.length} lỗi:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}

const updatedAt =
  loadPatches()
    .map((p) => p.date)
    .sort()
    .at(-1) ?? '2026-12-25'
const file = <T>(items: T[]) => {
  const data: DataFile<T> = { version: 2, updatedAt, items }
  if (items.length === 0) return `${JSON.stringify(data)}\n`
  // Mỗi mục một dòng để git diff đọc được mà file không phình.
  const lines = items.map((x) => JSON.stringify(x)).join(',\n')
  return `${JSON.stringify({ ...data, items: [] }).slice(0, -2)}\n${lines}\n]}\n`
}
const outputs = {
  'public/data/places.json': file(catalog.places),
  'public/data/destinations.json': file(catalog.destinations),
  'public/data/events.json': file(catalog.events),
  'public/data/news.json': file(news),
}

for (const [path, text] of Object.entries(outputs)) {
  JSON.parse(text)
  const full = join(ROOT, path)
  if (args.includes('--check')) {
    if (!existsSync(full) || readFileSync(full, 'utf8') !== text) {
      console.error(`${path} không khớp với dữ liệu nguồn. Chạy "npm run data" rồi commit lại.`)
      process.exit(1)
    }
  } else {
    mkdirSync(join(ROOT, 'public/data'), { recursive: true })
    writeFileSync(full, text)
  }
}
if (!args.includes('--check')) writeReport(catalog, updatedAt)
const exact = catalog.places.filter((p) => p.geo === 'exact').length
console.log(
  `Dữ liệu đạt: ${catalog.places.length} chỗ (${exact} đã đối chiếu toạ độ), ${catalog.destinations.length} vùng, ${catalog.events.length} sự kiện.`,
)
