import { readData, type UserData } from '../../store/data'

const APP = 'xach-xe'

/** Ảnh để riêng khỏi phần chữ, mỗi ảnh một dòng, nên file vài chục MB vẫn không phải ghép thành một chuỗi khổng lồ. */
export function writeBackup(data: UserData, photos: [string, string][], now: number): string[] {
  const head = JSON.stringify({ app: APP, exportedAt: new Date(now).toISOString(), data })
  const parts = [`${head.slice(0, -1)},"photos":{`]
  photos.forEach(([id, url], i) => {
    parts.push(`${i > 0 ? ',' : ''}\n${JSON.stringify(id)}:${JSON.stringify(url)}`)
  })
  parts.push('\n}}\n')
  return parts
}

export type Backup =
  /** lost: số dấu trong file bị hỏng nên phải bỏ. */
  | { ok: true; data: UserData; photos: [string, string][]; lost: number }
  /** bad: không phải file sao lưu của app hoặc bị hỏng. newer: do bản app mới hơn tạo ra. */
  | { ok: false; why: 'bad' | 'newer' }

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

export function readBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, why: 'bad' }
  }
  if (!isRecord(raw) || raw.app !== APP || !isRecord(raw.data) || typeof raw.data.version !== 'number') {
    return { ok: false, why: 'bad' }
  }
  const data = readData(raw.data)
  if (!data) return { ok: false, why: 'newer' }
  const known = new Set(data.visits.map((v) => v.id))
  const photos = Object.entries(isRecord(raw.photos) ? raw.photos : {}).filter(
    (x): x is [string, string] => known.has(x[0]) && typeof x[1] === 'string' && x[1].startsWith('data:image/'),
  )
  const lost = (Array.isArray(raw.data.visits) ? raw.data.visits.length : 0) - data.visits.length
  return { ok: true, data: matchPhotos(data, new Set(photos.map(([id]) => id))), photos, lost }
}

/** Dấu nói là có ảnh mà không thấy ảnh thì bỏ cờ đó đi, để khỏi hiện khung trống. */
export const matchPhotos = (data: UserData, has: ReadonlySet<string>): UserData => ({
  ...data,
  visits: data.visits.map((v) => ({ ...v, hasPhoto: has.has(v.id) })),
})

/** xach-xe-2026-12-26.json, theo ngày trên máy. */
export function backupName(now: number): string {
  const d = new Date(now)
  const two = (n: number) => String(n).padStart(2, '0')
  return `xach-xe-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`
}
