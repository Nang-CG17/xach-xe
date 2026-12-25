// Quét file sắp công khai và lịch sử commit, tìm email, đường dẫn máy và từ riêng tư.
// Từ riêng (tên, nơi ở...) đọc từ .work/private-words.txt, mỗi dòng một từ. File đó không nằm trong git.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

const BINARY = /\.(png|ico|woff2?|jpe?g|webp)$/i
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g
const ALLOWED_EMAIL = /@(example\.(com|org)|users\.noreply\.github\.com)$|^noreply@anthropic\.com$/i
const HOME_PATH = /\/(Users|home)\/[a-z][\w.-]*|[A-Z]:\\Users\\/g

const WORDS_FILE = '.work/private-words.txt'
const privateWords = existsSync(WORDS_FILE)
  ? readFileSync(WORDS_FILE, 'utf8')
      .split('\n')
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean)
  : []

function problemsIn(text) {
  const found = [...text.matchAll(EMAIL)].map((m) => m[0]).filter((e) => !ALLOWED_EMAIL.test(e))
  found.push(...[...text.matchAll(HOME_PATH)].map((m) => m[0]))
  const lower = text.toLowerCase()
  found.push(...privateWords.filter((w) => lower.includes(w)).map((w) => `từ riêng "${w}"`))
  return [...new Set(found)]
}

const problems = []
const files = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean)
for (const file of files) {
  if (BINARY.test(file) || file === 'package-lock.json' || !existsSync(file)) continue
  for (const p of problemsIn(readFileSync(file, 'utf8'))) problems.push(`${file}: ${p}`)
}

const hasCommits = git('rev-list', '-n', '1', '--all').trim() !== ''
if (hasCommits) {
  for (const p of problemsIn(git('log', '--all', '--format=%an%n%ae%n%cn%n%ce%n%B')))
    problems.push(`lịch sử commit: ${p}`)
}

if (problems.length > 0) {
  console.error(`Có ${problems.length} chỗ lộ thông tin riêng:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(`Riêng tư: ${files.length} file và lịch sử commit đều sạch.`)
