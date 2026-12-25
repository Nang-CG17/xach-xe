import { update as change, get } from 'idb-keyval'
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { emptyData, readData, type UserData } from './data'

const KEY = 'xachxe-user'

/** Nơi cất dữ liệu, đưa vào từ ngoài để test được. */
export interface Vault {
  read: () => Promise<unknown>
  /** Đọc bản đang có, đổi rồi ghi lại, liền một mạch để tab khác không chen vào giữa. */
  change: (fn: (raw: unknown) => UserData) => Promise<void>
}

export type Patch = Partial<Omit<UserData, 'version'>>
/** Đổi danh sách thì đưa hàm, để nó chạy trên bản mới nhất chứ không đè lên thứ tab khác vừa lưu. */
export type Change = Patch | ((data: UserData) => Patch)

export interface UserState {
  data: UserData
  /** Đã đọc xong dữ liệu trên máy chưa. Chưa xong thì đừng hỏi lại những thứ có thể đã lưu. */
  ready: boolean
  /**
   * Vì sao chưa lưu được. Vẫn dùng được, mở lại là mất.
   * blocked: máy không cho (ẩn danh, hết chỗ). newer: dữ liệu do bản app mới hơn ghi, không dám đè.
   */
  problem: 'blocked' | 'newer' | null
  load: () => Promise<void>
  /** Đọc lại sau khi tab khác vừa lưu. */
  sync: () => Promise<void>
  update: (change: Change) => void
  /** Thay hết. Chỉ đổi khi ghi được, trả về có ghi được không. force: đè cả dữ liệu của bản app mới hơn. */
  replace: (data: UserData, force?: boolean) => Promise<boolean>
}

class NewerData extends Error {}

const apply = (data: UserData, c: Change): UserData => ({ ...data, ...(typeof c === 'function' ? c(data) : c) })

/** Phần nào không đổi thì giữ nguyên đối tượng cũ, để màn hình khỏi vẽ lại và khỏi tải lại thời tiết. */
function keepSame(old: UserData, next: UserData): UserData {
  const was = new Map<string, unknown>(Object.entries(old))
  const all = Object.entries(next)
  const same = all.filter(([k, v]) => JSON.stringify(was.get(k)) === JSON.stringify(v))
  if (same.length === all.length) return old
  return { ...next, ...Object.fromEntries(same.map(([k]) => [k, was.get(k)])) }
}

export function createUserStore(vault: Vault): StoreApi<UserState> {
  // Ghi lần lượt để lần ghi cũ không đè lên lần ghi mới.
  let queue: Promise<unknown> = Promise.resolve()
  /** Những thay đổi chưa xuống tới máy. Lần ghi sau sẽ thử lại cả những cái từng hỏng. */
  let pending: Change[] = []

  return createStore<UserState>()((setState, getState) => {
    const show = (stored: UserData) =>
      setState((s) => ({ data: keepSame(s.data, pending.reduce(apply, stored)), ready: true, problem: null }))
    const fail = (e: unknown) => setState({ ready: true, problem: e instanceof NewerData ? 'newer' : 'blocked' })
    const parse = (raw: unknown): UserData => {
      const data = readData(raw)
      if (!data) throw new NewerData()
      return data
    }
    const inTurn = <T>(job: () => Promise<T>): Promise<T> => {
      const next = queue.then(job)
      queue = next.catch(() => {})
      return next
    }

    const read = () =>
      inTurn(async () => {
        try {
          show(parse(await vault.read()))
        } catch (e) {
          fail(e)
        }
      })

    return {
      data: emptyData(),
      ready: false,
      problem: null,

      load: async () => {
        if (!getState().ready) await read()
      },
      sync: read,

      update: (c) => {
        pending.push(c)
        setState((s) => ({ data: apply(s.data, c) }))
        void inTurn(async () => {
          const batch = [...pending]
          if (batch.length === 0) return
          try {
            let stored = emptyData()
            await vault.change((raw) => {
              stored = batch.reduce(apply, parse(raw))
              return stored
            })
            pending = pending.slice(batch.length)
            show(stored)
          } catch (e) {
            fail(e)
          }
        })
      },

      replace: (data, force = false) =>
        inTurn(async () => {
          try {
            await vault.change((raw) => {
              if (!force) parse(raw)
              return data
            })
            pending = []
            show(data)
            return true
          } catch (e) {
            fail(e)
            return false
          }
        }),
    }
  })
}

let channel: BroadcastChannel | null = null

export const userStore = createUserStore({
  read: () => get<unknown>(KEY),
  change: async (fn) => {
    await change<unknown>(KEY, fn)
    channel?.postMessage('saved')
  },
})

/** Mở app ở nhiều tab: tab này lưu thì tab kia đọc lại. Tab bị cho ngủ có thể lỡ tin nên lúc hiện lại cũng đọc. */
export function linkTabs(): void {
  const sync = () => void userStore.getState().sync()
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(KEY)
    channel.onmessage = sync
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sync()
  })
}

/** Lấy đúng phần cần dùng: useUser((s) => s.data.home). */
export function useUser<T>(selector: (s: UserState) => T): T {
  return useStore(userStore, selector)
}
