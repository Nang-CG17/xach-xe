import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { type Catalog, loadCatalog } from '../lib/catalog'
import type { Destination, Place, PlaceEvent } from '../types'
import { userStore } from './user'

/** Một chỗ ghé được: địa điểm cố định hoặc sự kiện có ngày. */
export type Spot = Place | PlaceEvent

interface CatalogState {
  /** Kho chung cộng với những chỗ người dùng tự thêm. */
  catalog: Catalog | null
  spots: ReadonlyMap<string, Spot>
  dests: ReadonlyMap<string, Destination>
  status: 'loading' | 'ready' | 'error'
  load: () => Promise<void>
}

/** Gộp chỗ tự thêm vào kho chung, để bộ gợi ý và mọi trang dùng như nhau. */
export function withCustom(base: Catalog, custom: Place[]): Pick<CatalogState, 'catalog' | 'spots'> {
  const catalog = { ...base, places: [...base.places, ...custom] }
  return { catalog, spots: new Map([...catalog.places, ...catalog.events].map((p) => [p.id, p])) }
}

let base: Catalog | null = null

/** Kho địa điểm, tải một lần dùng chung cho mọi trang. */
export const catalogStore = createStore<CatalogState>()((set) => ({
  catalog: null,
  spots: new Map(),
  dests: new Map(),
  status: 'loading',
  load: async () => {
    set({ status: 'loading' })
    base = await loadCatalog()
    if (!base) return set({ status: 'error' })
    const dests = new Map(base.dests.map((d) => [d.id, d]))
    set({ ...withCustom(base, userStore.getState().data.custom), dests, status: 'ready' })
  },
}))

userStore.subscribe((now, before) => {
  if (base && now.data.custom !== before.data.custom) catalogStore.setState(withCustom(base, now.data.custom))
})

export function useCatalog<T>(selector: (s: CatalogState) => T): T {
  return useStore(catalogStore, selector)
}
