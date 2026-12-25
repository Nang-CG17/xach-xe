import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { type Filter, NO_FILTER } from './filter'

const PAGE = 40

interface ExploreState {
  filter: Filter
  view: 'list' | 'map'
  /** Đang vẽ bao nhiêu thẻ. Cuộn gần hết thì vẽ thêm, quay lại vẫn còn đủ để về đúng chỗ. */
  limit: number
  more: () => void
  set: (patch: Partial<Filter>) => void
  setView: (view: ExploreState['view']) => void
  /** Bỏ mọi điều kiện, kể cả ô tìm. */
  reset: () => void
}

/** Nhớ đang tìm gì trong phiên này, để xem một chỗ rồi quay lại không phải lọc lại từ đầu. */
const exploreStore = createStore<ExploreState>()((set) => ({
  filter: NO_FILTER,
  view: 'list',
  limit: PAGE,
  more: () => set((s) => ({ limit: s.limit + PAGE })),
  set: (patch) => set((s) => ({ filter: { ...s.filter, ...patch }, limit: PAGE })),
  setView: (view) => set({ view }),
  reset: () => set({ filter: NO_FILTER, limit: PAGE }),
}))

export function useExplore<T>(selector: (s: ExploreState) => T): T {
  return useStore(exploreStore, selector)
}
