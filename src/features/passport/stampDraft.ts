import { readSession, writeSession } from '../../lib/session'

/** Phần đang điền dở của một chỗ. Ảnh không cất ở đây được, chỉ nhớ là đã từng có để nhắc đính lại. */
export interface DraftRow {
  id: string
  at: number
  went: boolean
  rating: number
  note: string
  hadPhoto: boolean
}

const isRow = (x: unknown): x is DraftRow =>
  typeof x === 'object' &&
  x !== null &&
  'id' in x &&
  typeof x.id === 'string' &&
  'at' in x &&
  typeof x.at === 'number' &&
  'went' in x &&
  typeof x.went === 'boolean' &&
  'rating' in x &&
  typeof x.rating === 'number' &&
  'note' in x &&
  typeof x.note === 'string' &&
  'hadPhoto' in x &&
  typeof x.hadPhoto === 'boolean'

/** Đọc bản nháp của một trang đóng dấu hay sửa dấu, theo mã chỗ. Tải lại hay lỡ tay quay lại thì vẫn còn. */
export function readDraft(key: string): Map<string, DraftRow> {
  const raw = readSession(`dau:${key}`)
  return new Map((Array.isArray(raw) ? raw.filter(isRow) : []).map((r) => [r.id, r]))
}

export const writeDraft = (key: string, rows: DraftRow[] | null): void => writeSession(`dau:${key}`, rows)
