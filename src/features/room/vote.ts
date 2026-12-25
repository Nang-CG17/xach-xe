import { decodeVote, encodeVote, readBallots, writeBallots } from './protocol'
import { myBallot, type Room, receive } from './room'
import { roomsStore } from './rooms'
import { seal, unseal } from './seal'

export type VoteResult = { why: 'ok'; roomId: string; names: string[] } | { why: 'bad' | 'newer' | 'no-room' }

/** Nhận phiếu từ một đoạn mã, hoặc cả đường link người ta dán vào. */
export async function takeVote(text: string): Promise<VoteResult> {
  const got = decodeVote(text.trim().split('#/phieu/').at(-1) ?? '')
  if (!got.ok) return { why: got.why }
  const { roomId, sealed } = got.value
  const room = roomsStore.getState().rooms.find((r) => r.info.id === roomId)
  if (!room) return { why: 'no-room' }
  const ballots = readBallots(await unseal(sealed, room.info.key, roomId), room.info.deck)
  if (ballots.length === 0) return { why: 'bad' }
  roomsStore.getState().edit(roomId, (r) => receive(r, ballots))
  return { why: 'ok', roomId, names: ballots.map((b) => b.name) }
}

/** Link phiếu của người đang cầm máy. */
export async function voteUrl(room: Room, page: Pick<Location, 'origin' | 'pathname'>): Promise<string | null> {
  const mine = myBallot(room)
  if (!mine) return null
  const { key, id, deck } = room.info
  return `${page.origin}${page.pathname}#/phieu/${encodeVote(id, await seal(writeBallots([mine], deck), key, id))}`
}
