import { get, set } from 'idb-keyval'
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { emptyData, readData, type UserData } from './data'

const KEY = 'xachxe-user'

/** Nơi cất dữ liệu, đưa vào từ ngoài để test được. */
export interface Vault {
  read: () => Promise<unknown>
  write: (data: UserData) => Promise<void>
}

export interface UserState {
  data: UserData
  /** Đã đọc xong dữ liệu trên máy chưa. Chưa xong thì đừng hỏi lại những thứ có thể đã lưu. */
  ready: boolean
  /** Máy không cho lưu (ẩn danh, hết chỗ). Vẫn dùng được, mở lại là mất. */
  saveFailed: boolean
  load: () => Promise<void>
  update: (patch: Partial<Omit<UserData, 'version'>>) => void
}

export function createUserStore(vault: Vault): StoreApi<UserState> {
  // Ghi lần lượt để lần ghi cũ không đè lên lần ghi mới.
  let queue: Promise<void> = Promise.resolve()
  let locked = false

  return createStore<UserState>()((setState, getState) => ({
    data: emptyData(),
    ready: false,
    saveFailed: false,

    load: async () => {
      if (getState().ready) return
      try {
        const data = readData(await vault.read())
        locked = data === null
        setState({ data: data ?? emptyData(), ready: true, saveFailed: locked })
      } catch {
        setState({ ready: true, saveFailed: true })
      }
    },

    update: (patch) => {
      setState((s) => ({ data: { ...s.data, ...patch } }))
      if (locked) return
      queue = queue.then(async () => {
        try {
          await vault.write(getState().data)
          setState({ saveFailed: false })
        } catch {
          setState({ saveFailed: true })
        }
      })
    },
  }))
}

export const userStore = createUserStore({ read: () => get<unknown>(KEY), write: (data) => set(KEY, data) })

/** Lấy đúng phần cần dùng: useUser((s) => s.data.home). */
export function useUser<T>(selector: (s: UserState) => T): T {
  return useStore(userStore, selector)
}
