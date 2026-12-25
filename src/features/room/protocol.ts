import { checksum, decodeKeo, from36, to36 } from '../../lib/share'
import type { Ask, Span, Who } from '../../types'
import { fromText, fromUtf8, randomText, toText, utf8 } from './bytes'

/** Đổi cách ghi link hay phiếu thì tăng số này: máy bản cũ sẽ báo cập nhật chứ không hiểu sai. */
export const ROOM_VERSION = '1'
export const MAX_NAME = 20
/** Quá số này thì bỏ qua người mới, để tin rác không làm phình phòng. */
export const MAX_MEMBERS = 20
const MAX_DECK = 20
const MIN = 60_000

/** Phần cố định của phòng. Nằm trọn trong link nên khách vào là quẹt được ngay, kể cả khi không nối được phòng. */
export interface RoomInfo {
  id: string
  /** Khoá mã hoá. Chỉ đi theo link, không bao giờ gửi lên máy chủ trung gian. */
  key: string
  /** Mã của chủ phòng. */
  host: string
  hostName: string
  ask: Pick<Ask, 'span' | 'start' | 'who'>
  /** Các chỗ để quẹt: "p:<mã chỗ>" hoặc "d:<mã vùng>". */
  deck: string[]
}

/** Phiếu của một người: luôn là ảnh chụp đầy đủ, nên tới trễ, tới hai lần hay lộn thứ tự đều không sao. */
export interface Ballot {
  id: string
  name: string
  /** Tăng sau mỗi lần đổi, số lớn hơn là mới hơn. */
  seq: number
  /** Đã quẹt bao nhiêu thẻ. */
  seen: number
  likes: string[]
  /** Chủ phòng đã mở kết quả cho cả nhóm coi. */
  open: boolean
  /** Kèo đã chốt, dạng mã trong link kèo. Chỉ của chủ phòng mới có giá trị. */
  final: string | null
}

export const newRoomId = (): string => randomText(9)
export const newKey = (): string => randomText(16)
export const newMemberId = (): string => randomText(6)

export const cleanName = (s: string): string => [...s.trim().replace(/\s+/g, ' ')].slice(0, MAX_NAME).join('')

const SPANS: Record<string, Span> = { s: 'short', h: 'half', d: 'day', o: 'overnight' }
const WHOS: Record<string, Who> = { s: 'solo', d: 'doi', b: 'ban', g: 'gia-dinh' }
const letterOf = (table: Record<string, string>, value: string): string =>
  Object.entries(table).find(([, v]) => v === value)?.[0] ?? ''

/** 1_<kiểm tra>_<phòng>_<khoá>_<chủ>_<tên>_<rảnh><đi với>_<giờ đi>_<thẻ>_<thẻ>... */
export function encodeRoom({ id, key, host, hostName, ask, deck }: RoomInfo): string {
  const kind = letterOf(SPANS, ask.span) + letterOf(WHOS, ask.who)
  const cards = deck.map((k) => k.replace(':', '.'))
  const body = [id, key, host, toText(utf8(hostName)), kind, to36(ask.start / MIN), ...cards].join('_')
  return `${ROOM_VERSION}_${checksum(body)}_${body}`
}

export type Opened<T> = { ok: true; value: T } | { ok: false; why: 'bad' | 'newer' }

/** Tách phần thân sau khi kiểm phiên bản và đoạn kiểm tra. */
function open(code: string): Opened<string[]> {
  const [version = '', check, ...fields] = code.split('_')
  if (/^\d+$/.test(version) && Number(version) > Number(ROOM_VERSION)) return { ok: false, why: 'newer' }
  if (version !== ROOM_VERSION || check !== checksum(fields.join('_'))) return { ok: false, why: 'bad' }
  return { ok: true, value: fields }
}

const isBytes = (s: string | undefined, length: number): s is string =>
  s !== undefined && fromText(s)?.length === length

export function decodeRoom(code: string): Opened<RoomInfo> {
  const got = open(code)
  if (!got.ok) return got
  const bad = { ok: false, why: 'bad' } as const
  const [id, key, host, nameRaw = '', kind = '', startRaw, ...cards] = got.value
  const name = fromUtf8(fromText(nameRaw) ?? new Uint8Array())
  const [span, who] = [SPANS[kind[0] ?? ''], WHOS[kind[1] ?? '']]
  const start = from36(startRaw, Number.MAX_SAFE_INTEGER)
  const deck = cards.filter((c) => /^[pd]\.[a-z0-9-]{1,80}$/.test(c)).map((c) => c.replace('.', ':'))
  if (!isBytes(id, 9) || !isBytes(key, 16) || !isBytes(host, 6) || !span || !who || start === null) return bad
  if (deck.length !== cards.length || deck.length === 0 || deck.length > MAX_DECK) return bad
  const info = { id, key, host, hostName: cleanName(name ?? ''), ask: { span, who, start: start * MIN }, deck }
  return { ok: true, value: info }
}

export const isDone = (b: Ballot, deck: string[]): boolean => b.seen >= deck.length

/**
 * Tin gửi đi: phiếu của mình và mọi phiếu đã biết. Nhờ vậy còn một người trong phòng là người vào sau thấy đủ,
 * kể cả khi máy chủ không giữ tin. Ai chưa quẹt xong thì không gửi đã thích gì, chỉ gửi đang tới đâu.
 */
export function writeBallots(all: Ballot[], deck: string[]): string {
  return JSON.stringify(
    all.map((b) => {
      const likes = isDone(b, deck) ? b.likes.map((k) => deck.indexOf(k)) : null
      return [b.id, b.name, b.seq, b.seen, likes, b.open ? 1 : 0, b.final]
    }),
  )
}

const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0

/** Đọc các phiếu nhận được. Người khác có thể gửi bất cứ thứ gì nên kiểm từng phần, phiếu hỏng thì bỏ. */
export function readBallots(text: string | null, deck: string[]): Ballot[] {
  try {
    const raw: unknown = JSON.parse(text ?? '')
    return Array.isArray(raw) ? raw.slice(0, MAX_MEMBERS).flatMap((x) => readBallot(x, deck) ?? []) : []
  } catch {
    return []
  }
}

export function readBallot(raw: unknown, deck: string[]): Ballot | null {
  if (!Array.isArray(raw)) return null
  const [id, name, seq, seen, likes, open, final]: unknown[] = raw
  if (typeof id !== 'string' || !isBytes(id, 6) || typeof name !== 'string' || !isCount(seq) || !isCount(seen)) {
    return null
  }
  if (seen > deck.length || !(likes === null || (Array.isArray(likes) && likes.every(isCount)))) return null
  if (!(final === null || (typeof final === 'string' && decodeKeo(final)))) return null
  const picked = new Set<unknown>(likes ?? [])
  return {
    id,
    name: cleanName(name) || 'Bạn giấu tên',
    seq,
    seen: likes === null ? Math.min(seen, deck.length - 1) : seen,
    likes: deck.filter((_, i) => picked.has(i)),
    open: open === 1,
    final,
  }
}

/** Gộp một phiếu mới nhận. Phiếu cũ hơn cái đang có thì bỏ. */
export function mergeBallot(all: Ballot[], next: Ballot): Ballot[] {
  const old = all.find((b) => b.id === next.id)
  if (!old) return all.length < MAX_MEMBERS ? [...all, next] : all
  return next.seq > old.seq ? all.map((b) => (b.id === next.id ? next : b)) : all
}

/** Quẹt thẻ đang mở. */
export function swipe(b: Ballot, deck: string[], like: boolean): Ballot {
  const card = deck[b.seen]
  if (card === undefined) return b
  return { ...b, seq: b.seq + 1, seen: b.seen + 1, likes: like ? [...b.likes, card] : b.likes }
}

/** Lùi lại một thẻ. */
export function unswipe(b: Ballot, deck: string[]): Ballot {
  if (b.seen === 0) return b
  const card = deck[b.seen - 1]
  return { ...b, seq: b.seq + 1, seen: b.seen - 1, likes: b.likes.filter((k) => k !== card) }
}

export interface Score {
  key: string
  likes: number
}

export interface Outcome {
  /** Số người đã quẹt xong. */
  voters: number
  /** Chỗ ai cũng thích. */
  all: Score[]
  /** Các chỗ còn lại có người thích, nhiều phiếu nhất đứng trước. */
  rest: Score[]
}

/** Chỉ tính người đã quẹt xong. Bằng phiếu thì giữ thứ tự trong bộ bài: đứng trước là hợp yêu cầu hơn. */
export function outcome(ballots: Ballot[], deck: string[]): Outcome {
  const done = ballots.filter((b) => isDone(b, deck))
  const scores = deck
    .map((key) => ({ key, likes: done.filter((b) => b.likes.includes(key)).length }))
    .filter((s) => s.likes > 0)
    .sort((a, b) => b.likes - a.likes)
  const all = scores.filter((s) => s.likes === done.length)
  return { voters: done.length, all, rest: scores.slice(all.length) }
}

/** Link phiếu, dùng khi không nối được phòng: 1_<kiểm tra>_<phòng>_<phiếu đã khoá>_z. Chữ z để link không kết thúc bằng dấu chấm. */
export function encodeVote(roomId: string, sealed: Uint8Array): string {
  const body = `${roomId}_${toText(sealed)}_z`
  return `${ROOM_VERSION}_${checksum(body)}_${body}`
}

export function decodeVote(code: string): Opened<{ roomId: string; sealed: Uint8Array<ArrayBuffer> }> {
  const got = open(code)
  if (!got.ok) return got
  const [roomId, sealedRaw = ''] = got.value
  const sealed = fromText(sealedRaw)
  return isBytes(roomId, 9) && sealed ? { ok: true, value: { roomId, sealed } } : { ok: false, why: 'bad' }
}
