// Đưa file vá của lượt tuần vào dữ liệu: node scripts/weekly/apply.ts [file]   mặc định .work/weekly/va.json
//   Qua hết mọi cổng thì để lại file trong data/patches/ và dữ liệu đã dựng. Hỏng cổng nào thì trả lại y như cũ.
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Boundaries } from '../data/areas.ts'
import { checkCatalog } from '../data/check.ts'
import { open } from '../data/links.ts'
import { loadCatalog, ROOT, readJson } from '../data/load.ts'
import { applyPatch, type Patch } from '../data/patch.ts'
import { checkWeekly, linksIn, nextWeeklyFile, summary, vnDate } from './rules.ts'

const today = vnDate(Date.now())
const draft = process.argv[2] ?? '.work/weekly/va.json'

function stop(why: string, list: string[] = []): never {
  console.error([why, ...list.map((x) => `- ${x}`)].join('\n'))
  process.exit(1)
}

const git = spawnSync('git', ['status', '--porcelain', '--', 'data', 'public/data'], { cwd: ROOT, encoding: 'utf8' })
if (git.status !== 0 || git.stdout.trim()) stop('Dữ liệu đang có thay đổi chưa đẩy, xử lý xong lượt đó đã.')
const name = nextWeeklyFile(readdirSync(join(ROOT, 'data/patches')), today)
if (!name) stop('Hôm nay chạy quá nhiều lượt rồi.')
const target = join(ROOT, 'data/patches', name)
const patch: Patch = JSON.parse(readFileSync(join(ROOT, draft), 'utf8'))
const before = loadCatalog()
const after = applyPatch(before, patch)
const problems = [
  ...checkWeekly(patch, before, after, today),
  ...checkCatalog(after, readJson<Boundaries>('data/boundaries.json'), { strict: true }),
]
if (problems.length > 0) stop(`File vá có ${problems.length} lỗi, chưa đụng gì tới dữ liệu:`, problems)

const dead: string[] = []
await Promise.all(
  linksIn(patch).map(async (url) => {
    let page = await open(url)
    // Mạng chập một nhịp thì thử lại; trang chặn máy đọc vẫn tính là còn sống.
    if (page.verdict === 'không mở được') page = await open(url)
    if (page.verdict === 'chết' || page.verdict === 'không mở được') dead.push(`${url} (${page.verdict} ${page.text})`)
  }),
)
if (dead.length > 0) stop('Có link nguồn không mở được, thay nguồn khác rồi chạy lại:', dead)

const run = (args: string[]) => spawnSync('npm', ['run', '-s', ...args], { cwd: ROOT, encoding: 'utf8' })
writeFileSync(target, `${JSON.stringify(patch, null, 1)}\n`)
for (const step of ['data', 'lint', 'typecheck', 'test', 'build']) {
  const { status, stdout, stderr } = run([step])
  console.log(`${status === 0 ? 'ĐẠT ' : 'HỎNG'} ${step}`)
  if (status !== 0) {
    rmSync(target)
    run(['data'])
    stop(`Hỏng ở bước ${step}, đã trả dữ liệu về như cũ:`, [`${stdout}\n${stderr}`.trim().slice(-3000)])
  }
}
console.log(`Xong: ${summary(patch)}. Chưa đẩy lên, chạy tiếp: node scripts/weekly/publish.ts`)
