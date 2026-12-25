import { update as change, get } from 'idb-keyval'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { getNow } from '../../lib/clock'
import { decodeRoom, encodeRoom, mergeBallot, readBallot } from './protocol'
import { isOld, type Room } from './room'

const KEY = 'xachxe-rooms'
const VERSION = 1

interface Saved {
  version: number
  /** Tên dùng lần trước, để khỏi gõ lại. */
  name: string
  rooms: Room[]
}

interface RoomsState {
  rooms: Room[]
  name: string
  ready: boolean
  load: () => Promise<void>
  /** Thêm phòng mới hoặc ghi đè phòng cùng mã. */
  put: (room: Room, name?: string) => void
  edit: (id: string, fn: (room: Room) => Room) => void
  remove: (id: string) => void
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

const isAsk = (x: unknown): x is NonNullable<Room['ask']> =>
  isRecord(x) && typeof x.start === 'number' && typeof x.text === 'string' && Array.isArray(x.moods)

/** Phần cố định cất dưới dạng mã trong link, nên đọc lại là đã được kiểm từng phần. */
const pack = ({ info, ...rest }: Room) => ({ ...rest, code: encodeRoom(info) })

function readRoom(x: unknown): Room | null {
  if (!isRecord(x) || typeof x.code !== 'string' || !Array.isArray(x.ballots)) return null
  const info = decodeRoom(x.code)
  if (!info.ok || typeof x.me !== 'string' || typeof x.createdAt !== 'number') return null
  const { deck } = info.value
  const ballots = x.ballots.flatMap((b) => {
    if (!isRecord(b) || !Array.isArray(b.likes)) return []
    const likes = b.likes.map((k) => deck.indexOf(String(k)))
    const got = readBallot([b.id, b.name, b.seq, b.seen, likes, b.open ? 1 : 0, b.final], deck)
    return got ?? []
  })
  if (!ballots.some((b) => b.id === x.me)) return null
  const ask = isAsk(x.ask) ? x.ask : null
  return { info: info.value, ask, me: x.me, local: x.local === true, ballots, createdAt: x.createdAt }
}

function readSaved(raw: unknown): Saved {
  if (!isRecord(raw) || raw.version !== VERSION) return { version: VERSION, name: '', rooms: [] }
  const rooms = (Array.isArray(raw.rooms) ? raw.rooms : []).flatMap((r) => readRoom(r) ?? [])
  return { version: VERSION, name: typeof raw.name === 'string' ? raw.name : '', rooms }
}

/** Các phòng đang chơi trên máy này. Để riêng khỏi dữ liệu chính vì chỉ sống vài ngày và không cần sao lưu. */
export const roomsStore = createStore<RoomsState>()((set, getState) => {
  let queue: Promise<unknown> = Promise.resolve()
  const save = (fn: (old: Saved) => Partial<Saved>) => {
    queue = queue
      .then(() =>
        change<unknown>(KEY, (raw) => {
          const old = readSaved(raw)
          const next = { ...old, ...fn(old) }
          return { ...next, rooms: next.rooms.map(pack) }
        }),
      )
      // Không lưu được thì vẫn chơi được, chỉ là tải lại trang phải vào phòng lại.
      .catch(() => {})
  }
  const saveRoom = (room: Room) =>
    save(({ rooms }) => {
      // Phòng mở ở hai tab: giữ phiếu mới nhất của từng người.
      const old = rooms.find((r) => r.info.id === room.info.id)
      const ballots = old ? old.ballots.reduce(mergeBallot, room.ballots) : room.ballots
      return { rooms: [{ ...room, ballots }, ...rooms.filter((r) => r !== old)] }
    })

  return {
    rooms: [],
    name: '',
    ready: false,
    load: async () => {
      if (getState().ready) return
      const saved = readSaved(await get<unknown>(KEY).catch(() => null))
      const rooms = saved.rooms.filter((r) => !isOld(r, getNow()))
      set({ name: saved.name, rooms, ready: true })
      if (rooms.length < saved.rooms.length) save(() => ({ rooms }))
    },
    put: (room, name) => {
      set((s) => ({
        name: name ?? s.name,
        rooms: [room, ...s.rooms.filter((r) => r.info.id !== room.info.id)],
      }))
      if (name !== undefined) save(() => ({ name }))
      saveRoom(room)
    },
    edit: (id, fn) => {
      const old = getState().rooms.find((r) => r.info.id === id)
      const room = old && fn(old)
      if (!room || room === old) return
      set((s) => ({ rooms: s.rooms.map((r) => (r === old ? room : r)) }))
      saveRoom(room)
    },
    remove: (id) => {
      set((s) => ({ rooms: s.rooms.filter((r) => r.info.id !== id) }))
      save(({ rooms }) => ({ rooms: rooms.filter((r) => r.info.id !== id) }))
    },
  }
})

export function useRooms<T>(selector: (s: RoomsState) => T): T {
  return useStore(roomsStore, selector)
}
