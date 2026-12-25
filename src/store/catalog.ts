import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { type Catalog, loadCatalog } from '../lib/catalog'
import type { Destination, Place, PlaceEvent } from '../types'

/** Một chỗ ghé được: địa điểm cố định hoặc sự kiện có ngày. */
export type Spot = Place | PlaceEvent

interface CatalogState {
  catalog: Catalog | null
  spots: ReadonlyMap<string, Spot>
  dests: ReadonlyMap<string, Destination>
  status: 'loading' | 'ready' | 'error'
  load: () => Promise<void>
}

/** Kho địa điểm, tải một lần dùng chung cho mọi trang. */
export const catalogStore = createStore<CatalogState>()((set) => ({
  catalog: null,
  spots: new Map(),
  dests: new Map(),
  status: 'loading',
  load: async () => {
    set({ status: 'loading' })
    const catalog = await loadCatalog()
    if (!catalog) return set({ status: 'error' })
    const spots = new Map([...catalog.places, ...catalog.events].map((p) => [p.id, p]))
    const dests = new Map(catalog.dests.map((d) => [d.id, d]))
    set({ catalog, spots, dests, status: 'ready' })
  },
}))

export function useCatalog<T>(selector: (s: CatalogState) => T): T {
  return useStore(catalogStore, selector)
}
