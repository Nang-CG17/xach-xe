import type { NewsItem, Place, PlaceEvent } from '../../src/types.ts'
import { type Catalog, type Fields, type Patch, publicFields } from '../data/patch.ts'

/** Trần của một lượt tuần. Vượt là không cho lên, để một lượt hỏng không phá được nhiều. */
export const LIMITS = { newPlaces: 5, edits: 40, newEvents: 15, news: 10 }
export const REVIEW = 30
/** Sự kiện bắt đầu trong chừng này ngày thì soát lại ngày giờ. */
const EVENT_AHEAD = 45
const DAY = 86_400_000
const BUSINESS = ['cafe', 'food', 'activity', 'fun']
/** Những trường một lượt tuần không được đụng: sai một cái là chỗ đó chạy qua quận khác. */
const LOCKED = ['id', 'lat', 'lng', 'geo', 'region', 'dest', 'area', 'custom']
const DEST_FIELDS = ['motoNote', 'motoSrc', 'stayNote', 'months']

export interface Evidence {
  url: string
  /** YYYY-MM hoặc YYYY-MM-DD: lúc bài được đăng hoặc trang được cập nhật. */
  date: string
  says: string
}

/** Ngày hôm nay ở Việt Nam, dạng YYYY-MM-DD. */
export const vnDate = (ms: number): string => new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10)

export const addDays = (date: string, n: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)

/** Hai cuối tuần sắp tới, mỗi cái là [thứ 7, Chủ nhật]. Chạy đúng cuối tuần thì tính luôn cuối tuần đó. */
export function weekends(today: string): [string, string][] {
  const day = new Date(`${today}T00:00:00Z`).getUTCDay()
  const sat = addDays(today, day === 0 ? -1 : 6 - day)
  return [
    [sat, addDays(sat, 1)],
    [addDays(sat, 7), addDays(sat, 8)],
  ]
}

const WEEKLY = /-zz-tuan\d*\.json$/
const MAX_A_DAY = 9

/** Tên file vá của các lượt tuần, cũ trước mới sau. Có `day` thì chỉ lấy ngày đó. */
export const weeklyFiles = (files: string[], day = ''): string[] =>
  files.filter((f) => WEEKLY.test(f) && f.startsWith(day)).sort()

/** Tên file cho lượt tiếp theo trong ngày: zz-tuan, zz-tuan2, ... để xếp sau lượt trước. null là hôm đó chạy quá nhiều. */
export function nextWeeklyFile(files: string[], day: string): string | null {
  const n = weeklyFiles(files, day).length + 1
  return n > MAX_A_DAY ? null : `${day}-zz-tuan${n === 1 ? '' : n}.json`
}

/**
 * Những chỗ lâu chưa soát nhất. Cùng ngày soát thì chỗ chưa qua lượt tuần nào (`done`) trước, rồi cơ sở kinh doanh,
 * rồi chỗ có nguồn cũ hơn. Cả kho được soát cùng một ngày lúc dựng, thiếu `done` thì lượt sau soát lại y lượt trước.
 */
export function pickReview(places: Place[], done: ReadonlySet<string> = new Set(), n = REVIEW): Place[] {
  const rank = (p: Place) =>
    [p.checkedAt ?? '0', done.has(p.id) ? '1' : '0', BUSINESS.includes(p.cat) ? '0' : '1', p.srcDate ?? '0', p.id].join(
      '|',
    )
  return places
    .filter((p) => p.closed === null)
    .sort((a, b) => (rank(a) < rank(b) ? -1 : 1))
    .slice(0, n)
}

/** Sự kiện đang có mà sắp diễn ra hoặc chưa chắc ngày, cần coi lại. */
export const pickEvents = (events: PlaceEvent[], today: string): PlaceEvent[] =>
  events.filter((e) => e.end >= today && (!e.sure || e.start <= addDays(today, EVENT_AHEAD)))

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

export function evidenceOf(fields: object): Evidence[] {
  const list: unknown = '_evidence' in fields ? fields._evidence : []
  if (!Array.isArray(list)) return []
  return list.flatMap((x: unknown) =>
    isRecord(x) && typeof x.url === 'string' && typeof x.date === 'string' && typeof x.says === 'string'
      ? [{ url: x.url, date: x.date, says: x.says }]
      : [],
  )
}

function hostOf(url: string): string | null {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.hostname.replace(/^www\./, '') : null
  } catch {
    return null
  }
}

/** Bao nhiêu trang khác nhau nói điều này trong 12 tháng gần đây. */
function freshHosts(fields: object, today: string): number {
  const since = addDays(today, -366).slice(0, 7)
  const fresh = evidenceOf(fields).filter((e) => e.date.slice(0, 7) >= since && e.date.slice(0, 7) <= today.slice(0, 7))
  return new Set(fresh.map((e) => hostOf(e.url)).filter((h) => h !== null)).size
}

/** Mọi link cần mở thử trước khi cho lên. */
export function linksIn(patch: Patch): string[] {
  const all = [
    ...Object.values(patch.places ?? {}),
    ...Object.values(patch.events ?? {}),
    ...Object.values(patch.destinations ?? {}),
    ...(patch.addPlaces ?? []),
    ...(patch.addEvents ?? []),
  ]
  return [
    ...new Set(
      all.flatMap((x) => [
        ...evidenceOf(x).map((e) => e.url),
        ...('src' in x && typeof x.src === 'string' ? [x.src] : []),
        ...('motoSrc' in x && Array.isArray(x.motoSrc) ? x.motoSrc : []),
      ]),
    ),
  ]
}

/** Chữ hiện cho người dùng không được lẫn link hay mã HTML chép từ trang nguồn. */
function dirtyText(fields: Fields<Place> | Fields<PlaceEvent>): boolean {
  const texts = [fields.name, fields.desc, fields.tips, fields.hours, fields.address, ...(fields.tags ?? [])]
  return texts.some((t) => typeof t === 'string' && /https?:|www\.|<\/?[a-z]/i.test(t))
}

/** Luật riêng của lượt tuần, chạy thêm ngoài bộ kiểm tra dữ liệu chung. Rỗng là đạt. */
export function checkWeekly(patch: Patch, before: Catalog, after: Catalog, today: string): string[] {
  const bad: string[] = []
  const edits = Object.entries(patch.places ?? {})
  const eventEdits = Object.entries(patch.events ?? {})
  const destEdits = Object.entries(patch.destinations ?? {})
  const { addPlaces = [], addEvents = [], news = [] } = patch
  const cap = (what: string, n: number, max: number) => {
    if (n > max) bad.push(`${what}: ${n}, trần là ${max}`)
  }
  if (patch.date !== today) bad.push(`date phải là hôm nay (${today})`)
  if (patch.drop || patch.addDestinations) bad.push('lượt tuần không được bỏ chỗ hay thêm vùng')
  cap('chỗ mới', addPlaces.length, LIMITS.newPlaces)
  cap('chỗ soát và sửa', edits.length + eventEdits.length + destEdits.length, LIMITS.edits)
  cap('sự kiện mới', addEvents.length, LIMITS.newEvents)
  cap('tin', news.length, LIMITS.news)

  for (const n of news) {
    if (/hôm nay|tối nay|ngày mai|tối mai/i.test(n.text))
      bad.push(`${n.id}: tin nằm lại cả tuần, ghi ngày thay cho "tối nay"`)
  }

  const told = (id: string, kind: NewsItem['kind']) => news.some((n) => n.id === id && n.kind === kind)
  for (const [id, fields] of edits) {
    const keys = Object.keys(publicFields(fields))
    const locked = keys.filter((k) => LOCKED.includes(k))
    if (locked.length > 0) bad.push(`${id}: không được sửa ${locked.join(', ')}`)
    if (keys.length > 0 && freshHosts(fields, today) < 1) bad.push(`${id}: có sửa mà không có nguồn trong 12 tháng`)
    if (fields.closed) {
      if (freshHosts(fields, today) < 2) bad.push(`${id}: báo đóng cửa phải có 2 trang khác nhau`)
      if (!told(id, 'closed')) bad.push(`${id}: đóng cửa mà chưa có dòng trong news`)
    }
    if (dirtyText(fields)) bad.push(`${id}: chữ có link hoặc mã HTML`)
  }
  for (const [id, fields] of eventEdits) {
    if (Object.keys(publicFields(fields)).length > 0 && freshHosts(fields, today) < 1) {
      bad.push(`${id}: có sửa mà không có nguồn trong 12 tháng`)
    }
    if (dirtyText(fields)) bad.push(`${id}: chữ có link hoặc mã HTML`)
  }
  for (const [id, fields] of destEdits) {
    const other = Object.keys(publicFields(fields)).filter((k) => !DEST_FIELDS.includes(k))
    if (other.length > 0) bad.push(`${id}: vùng chỉ được sửa ${DEST_FIELDS.join(', ')}`)
    if (fields.motoNote && !fields.motoSrc?.length) bad.push(`${id}: sửa motoNote phải kèm motoSrc`)
  }
  for (const p of addPlaces) {
    if (freshHosts(p, today) < 2) bad.push(`${p.id}: chỗ mới phải có 2 trang khác nhau trong 12 tháng`)
    if (p.geo === 'exact') bad.push(`${p.id}: chỗ mới để geo là approx`)
    if (!told(p.id, 'new')) bad.push(`${p.id}: chỗ mới mà chưa có dòng trong news`)
    if (dirtyText(p)) bad.push(`${p.id}: chữ có link hoặc mã HTML`)
  }
  for (const e of addEvents) {
    if (freshHosts(e, today) < 1) bad.push(`${e.id}: sự kiện phải có nguồn trong 12 tháng`)
    if (!e.end || e.end < today) bad.push(`${e.id}: sự kiện đã qua`)
    if (dirtyText(e)) bad.push(`${e.id}: chữ có link hoặc mã HTML`)
  }
  const kept = new Set([...after.places, ...after.events, ...after.destinations].map((x) => x.id))
  for (const { id } of [...before.places, ...before.events, ...before.destinations]) {
    if (!kept.has(id)) bad.push(`${id}: bị mất khỏi dữ liệu`)
  }
  return bad
}

/** Tóm tắt một dòng cho commit và báo cáo. */
export function summary(patch: Patch): string {
  const edited = Object.values(patch.places ?? {}).filter((f) => Object.keys(publicFields(f)).length > 0)
  const parts = [
    [patch.addEvents?.length ?? 0, 'sự kiện mới'],
    [patch.addPlaces?.length ?? 0, 'chỗ mới'],
    [Object.keys(patch.places ?? {}).length, 'chỗ đã soát'],
    [edited.length, 'chỗ có sửa'],
    [edited.filter((f) => f.closed).length, 'chỗ đóng cửa'],
  ] as const
  return parts
    .filter(([n]) => n > 0)
    .map(([n, what]) => `${n} ${what}`)
    .join(', ')
}
