import { buildAround, buildDeck, type Ctx } from '../../engine'
import { DAY } from '../../lib/time'
import type { Ask, Keo } from '../../types'
import {
  type Ballot,
  cleanName,
  isDone,
  mergeBallot,
  newKey,
  newMemberId,
  newRoomId,
  type RoomInfo,
  swipe,
  unswipe,
} from './protocol'

/** Một phòng đang giữ trên máy này. */
export interface Room {
  info: RoomInfo
  /** Yêu cầu đầy đủ, chỉ máy mở phòng mới có. Khách không cần: chủ phòng ghép lịch trình rồi gửi. */
  ask: Ask | null
  /** Mã của người đang cầm máy. */
  me: string
  /** Chuyền một máy cho nhau từ đầu, không cần mạng. */
  local: boolean
  /** Phòng qua mạng mà chủ phòng đang đưa máy cho người ngồi cạnh. Đường nối vẫn giữ. */
  passing: boolean
  ballots: Ballot[]
  createdAt: number
}

const DECK = 10
/** Ít hơn thì quẹt chẳng ra gì. */
const MIN_DECK = 3

type RoomCtx = Omit<Ctx, 'seen'>

/** Máy khác không có chỗ tự thêm nên không đưa vào phòng. */
const shared = (ctx: RoomCtx): Ctx => ({ ...ctx, places: ctx.places.filter((p) => !p.custom), seen: [] })

/** Ghép kèo quanh một thẻ. Null khi giờ này không đi được nữa. */
export const keoFor = (key: string, ask: Ask, ctx: RoomCtx): Keo | null => buildAround(key, ask, shared(ctx))

/** Bộ bài chỉ gồm những chỗ chắc chắn ghép được lịch trình. Null khi quá ít chỗ hợp. */
export function drawDeck(ask: Ask, ctx: RoomCtx): string[] | null {
  const pool = [...new Set(buildDeck(ask, shared(ctx), DECK + 5))]
  const deck = pool.filter((key) => keoFor(key, ask, ctx)).slice(0, DECK)
  return deck.length >= MIN_DECK ? deck : null
}

const blank = (id: string, name: string): Ballot => ({
  id,
  name: cleanName(name),
  seq: 1,
  seen: 0,
  likes: [],
  open: false,
  final: null,
})

export function createRoom(name: string, ask: Ask, deck: string[], local: boolean, now: number): Room {
  const me = newMemberId()
  const { span, start, who } = ask
  const info = { id: newRoomId(), key: newKey(), host: me, hostName: cleanName(name), ask: { span, start, who }, deck }
  return { info, ask, me, local, passing: false, ballots: [blank(me, name)], createdAt: now }
}

export function joinRoom(info: RoomInfo, name: string, now: number): Room {
  const me = newMemberId()
  return { info, ask: null, me, local: false, passing: false, ballots: [blank(me, name)], createdAt: now }
}

export const myBallot = (r: Room): Ballot | undefined => r.ballots.find((b) => b.id === r.me)
export const isHost = (r: Room): boolean => r.ask !== null
export const hasVoted = (r: Room, b: Ballot): boolean => isDone(b, r.info.deck)
const hostBallot = (r: Room): Ballot | undefined => r.ballots.find((b) => b.id === r.info.host)
export const isOpen = (r: Room): boolean => hostBallot(r)?.open ?? false
export const finalCode = (r: Room): string | null => hostBallot(r)?.final ?? null

/** Đổi phiếu của một người, luôn tăng số thứ tự để máy khác biết là mới hơn. */
function edit(r: Room, id: string, fn: (b: Ballot) => Ballot): Room {
  return { ...r, ballots: r.ballots.map((b) => (b.id === id ? { ...fn(b), seq: b.seq + 1 } : b)) }
}

export const vote = (r: Room, like: boolean): Room => edit(r, r.me, (b) => swipe(b, r.info.deck, like))
export const undoVote = (r: Room): Room => edit(r, r.me, (b) => unswipe(b, r.info.deck))
export const setOpen = (r: Room): Room => edit(r, r.info.host, (b) => ({ ...b, open: true }))
export const setFinal = (r: Room, final: string | null): Room => edit(r, r.info.host, (b) => ({ ...b, final }))

/** Chuyền máy: thêm người kế tiếp và đưa máy cho họ. */
export function nextPerson(r: Room, name: string): Room {
  const me = newMemberId()
  return { ...r, me, ballots: [...r.ballots, blank(me, name)] }
}

/** Phòng qua mạng: bắt đầu hoặc thôi chuyền máy. Thôi thì máy về lại tay chủ phòng. */
export const setPassing = (r: Room, passing: boolean): Room => ({ ...r, passing, me: passing ? r.me : r.info.host })

/** Tên để hiện, thêm số cho người trùng tên. Xếp theo mã người nên máy nào cũng ra cùng một số. */
export function labels(r: Room): Map<string, string> {
  const used = new Map<string, number>()
  const out = new Map<string, string>()
  for (const b of [...r.ballots].sort((x, y) => (x.id < y.id ? -1 : 1))) {
    const key = b.name.toLowerCase()
    const n = (used.get(key) ?? 0) + 1
    used.set(key, n)
    out.set(b.id, n > 1 ? `${b.name} (${n})` : b.name)
  }
  return out
}

/** Nhận phiếu từ máy khác. Phiếu của chính mình thì bản trên máy mới là bản đúng. */
export function receive(r: Room, incoming: Ballot[]): Room {
  const ballots = incoming.filter((b) => b.id !== r.me).reduce(mergeBallot, r.ballots)
  return ballots === r.ballots ? r : { ...r, ballots }
}

/** Giữ phòng thêm hai ngày sau giờ đi rồi dọn. */
export const isOld = (r: Room, now: number): boolean => now > r.info.ask.start + 2 * DAY

/** Đuôi đường dẫn của bước mời, để nút quay lại của máy cũng đi đúng bước. */
export const INVITE = '?moi=1'
