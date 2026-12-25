// Ghi .work/heartbeat.json để tác vụ canh gác biết đang có session làm việc.
// Dùng: node scripts/work/heartbeat.mjs "<việc đang làm>" <số phút dự kiến xong>
import { mkdirSync, writeFileSync } from 'node:fs'

const [task = 'không rõ', minutes = '60'] = process.argv.slice(2)
const now = new Date()
const expectedDoneAt = new Date(now.getTime() + Number(minutes) * 60_000)
mkdirSync('.work', { recursive: true })
writeFileSync(
  '.work/heartbeat.json',
  `${JSON.stringify({ at: now.toISOString(), task, expectedDoneAt: expectedDoneAt.toISOString() }, null, 2)}\n`,
)
console.log(`heartbeat: ${task}, dự kiến xong ${expectedDoneAt.toLocaleString('vi-VN')}`)
