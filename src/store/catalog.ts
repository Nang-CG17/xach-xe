import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { type Catalog, loadCatalog } from '../lib/catalog'

interface CatalogState {
  catalog: Catalog | null
  status: 'loading' | 'ready' | 'error'
  load: () => Promise<void>
}

/** Kho địa điểm, tải một lần dùng chung cho mọi trang. */
export const catalogStore = createStore<CatalogState>()((set) => ({
  catalog: null,
  status: 'loading',
  load: async () => {
    set({ status: 'loading' })
    const catalog = await loadCatalog()
    set({ catalog, status: catalog ? 'ready' : 'error' })
  },
}))

export function useCatalog<T>(selector: (s: CatalogState) => T): T {
  return useStore(catalogStore, selector)
}
