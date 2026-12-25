import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { likeSample, readSession, writeSession } from '../../lib/session'
import type { LatLng } from '../../types'
import { type Filter, NO_FILTER } from './filter'

const PAGE = 40
/** Đổi điều kiện lọc thì mọi thứ đang xem dở bắt đầu lại. */
const FRESH = { limit: PAGE, picked: [], camera: null }

interface ExploreState {
  filter: Filter
  view: 'list' | 'map'
  /** Bản đồ đang nhìn vào đâu, null là chưa mở lần nào hoặc vừa đổi điều kiện lọc. */
  camera: { center: LatLng; zoom: number } | null
  setCamera: (camera: ExploreState['camera']) => void
  /** Những chỗ đang hiện thẻ trên bản đồ. */
  picked: string[]
  pick: (ids: string[]) => void
  /** Đang vẽ bao nhiêu thẻ. Cuộn gần hết thì vẽ thêm, quay lại vẫn còn đủ để về đúng chỗ. */
  limit: number
  more: () => void
  set: (patch: Partial<Filter>) => void
  setView: (view: ExploreState['view']) => void
  /** Bỏ mọi điều kiện, kể cả ô tìm. */
  reset: () => void
}

const KEY = 'loc'
const VIEW = 'loc-xem'

/** Nhớ đang tìm gì trong phiên này, để xem một chỗ rồi quay lại không phải lọc lại từ đầu. */
const exploreStore = createStore<ExploreState>()((set) => ({
  filter: likeSample(NO_FILTER, readSession(KEY)) ?? NO_FILTER,
  view: readSession(VIEW) === 'map' ? 'map' : 'list',
  camera: null,
  setCamera: (camera) => set({ camera }),
  picked: [],
  pick: (picked) => set({ picked }),
  limit: PAGE,
  more: () => set((s) => ({ limit: s.limit + PAGE })),
  set: (patch) => set((s) => ({ filter: { ...s.filter, ...patch }, ...FRESH })),
  setView: (view) => set({ view }),
  reset: () => set({ filter: NO_FILTER, ...FRESH }),
}))

exploreStore.subscribe((s, before) => {
  if (s.filter !== before.filter) writeSession(KEY, s.filter)
  if (s.view !== before.view) writeSession(VIEW, s.view)
})

export function useExplore<T>(selector: (s: ExploreState) => T): T {
  return useStore(exploreStore, selector)
}
