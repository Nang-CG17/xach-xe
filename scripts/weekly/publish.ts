// Đẩy lượt tuần lên link thật: node scripts/weekly/publish.ts ["Tên model đang chạy"]
//   Chỉ commit file dữ liệu. Chờ CI, CI đỏ hai lần thì tự đảo ngược commit đó. Xanh thì thử link thật.
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { ROOT } from '../data/load.ts'
import type { Patch } from '../data/patch.ts'
import { summary, vnDate, weeklyFiles } from './rules.ts'

const DATA = ['data/patches', 'data/BAO-CAO.md', 'public/data']
const CI_TRIES = 60
const today = vnDate(Date.now())
const author = process.argv[2] ?? 'Claude'
const newest = weeklyFiles(readdirSync(join(ROOT, 'data/patches')), today).at(-1)

function stop(why: string): never {
  console.error(why)
  process.exit(1)
}
function sh(cmd: string, ...args: string[]): string {
  const { status, stdout, stderr } = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' })
  if (status !== 0) stop(`Hỏng ở "${cmd} ${args[0]}":\n${stdout}\n${stderr}`)
  return stdout.trimEnd()
}

/** Kết quả CI của đúng commit này: success, failure..., null là chờ quá lâu. */
async function ci(sha: string): Promise<{ id: string; result: string } | null> {
  for (let i = 0; i < CI_TRIES; i++) {
    await sleep(15_000)
    const row = spawnSync(
      'gh',
      [
        'run',
        'list',
        '--commit',
        sha,
        '--limit',
        '1',
        '--json',
        'databaseId,status,conclusion',
        '--jq',
        '.[]|[.databaseId,.status,.conclusion]|@tsv',
      ],
      { cwd: ROOT, encoding: 'utf8' },
    ).stdout.trim()
    const [id, status, result] = row.split('\t')
    if (id && status === 'completed') return { id, result: result ?? '' }
  }
  return null
}

if (!newest) stop('Chưa có lượt nào của hôm nay. Chạy apply.ts trước.')
if (!sh('git', 'status', '--porcelain', '--', `data/patches/${newest}`))
  stop('Lượt mới nhất của hôm nay đã đẩy rồi. Chạy apply.ts trước.')
if (sh('git', 'branch', '--show-current') !== 'main')
  stop('Đang không ở nhánh main, dừng để khỏi đụng việc của người khác.')
const others = sh('git', 'status', '--porcelain', '-uall')
  .split('\n')
  .filter((line) => line && !DATA.some((p) => line.slice(3).startsWith(p)))
if (others.length > 0) stop(`Thư mục đang có việc dở khác, dừng lại:\n${others.join('\n')}`)
sh('git', 'fetch', '-q', 'origin', 'main')
if (sh('git', 'rev-parse', 'HEAD') !== sh('git', 'rev-parse', 'origin/main'))
  stop('Máy và GitHub đang lệch nhau, dừng lại.')

const patch: Patch = JSON.parse(readFileSync(join(ROOT, 'data/patches', newest), 'utf8'))
sh('git', 'add', ...DATA)
const clean = spawnSync('npm', ['run', '-s', 'check:privacy'], { cwd: ROOT, encoding: 'utf8' })
if (clean.status !== 0) {
  sh('git', 'restore', '--staged', ...DATA)
  stop(`Chưa đẩy gì, bộ quét riêng tư báo:\n${clean.stdout}\n${clean.stderr}`)
}
sh(
  'git',
  'commit',
  '-qm',
  `Cập nhật dữ liệu ${today}: ${summary(patch)}\n\nCo-Authored-By: ${author} <noreply@anthropic.com>`,
)
sh('git', 'push', '-q', 'origin', 'main')
const sha = sh('git', 'rev-parse', 'HEAD')
console.log(`Đã đẩy ${sha.slice(0, 7)}, đang chờ CI`)

let done = await ci(sha)
if (done && done.result !== 'success') {
  console.log(`CI ${done.result}, chạy lại một lần`)
  sh('gh', 'run', 'rerun', done.id, '--failed')
  done = await ci(sha)
}
if (!done) stop('Chờ CI quá 15 phút. Dữ liệu đã đẩy nhưng chưa biết đã lên chưa, coi trang Actions trên GitHub.')
if (done.result !== 'success') {
  sh('git', 'revert', '--no-edit', sha)
  sh('git', 'push', '-q', 'origin', 'main')
  stop(`CI vẫn ${done.result}. Đã đảo ngược commit ${sha.slice(0, 7)}, link thật giữ bản cũ.`)
}
await sleep(5000)
const live = spawnSync(process.execPath, ['scripts/browser/smoke.mjs'], { cwd: ROOT, encoding: 'utf8' })
console.log(
  live.stdout
    .split('\n')
    .filter((l) => l && !l.startsWith('ĐẠT'))
    .join('\n'),
)
if (live.status !== 0) stop('Dữ liệu đã lên nhưng bài thử trên link thật có mục hỏng, coi ở trên.')
console.log(`Xong. Link thật đạt ${live.stdout.split('\n').filter((l) => l.startsWith('ĐẠT')).length} mục.`)
