import { useEffect } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { weatherPoints } from '../engine'
import type { Catalog } from '../lib/catalog'
import { getNow } from '../lib/clock'
import { loadWeather } from '../lib/forecast'
import { useOnline } from '../lib/useOnline'
import type { WeatherData } from '../lib/weather'
import type { Home, LatLng } from '../types'

interface WeatherState {
  data: WeatherData | null
  /** 'none': đã thử mà chưa có dự báo dùng được. */
  status: 'loading' | 'ready' | 'none'
  load: (points: LatLng[]) => Promise<void>
}

/** Bản dev: ?wx=kho, mua, nang, chua (không có dự báo), cham (5 giây sau mới có). */
async function devWeather(points: LatLng[]): Promise<WeatherData | null | undefined> {
  const wx = new URLSearchParams(window.location.search).get('wx')
  if (!wx) return undefined
  const { fakeWeather } = await import('../lib/fakeWeather')
  if (wx === 'cham') await new Promise((r) => setTimeout(r, 5000))
  const kind: Record<string, string> = { kho: 'khô', cham: 'khô', mua: 'mưa', nang: 'nắng gắt' }
  return fakeWeather(kind[wx] ?? '', points, getNow())
}

const weatherStore = createStore<WeatherState>()((set) => {
  let latest = 0
  return {
    data: null,
    status: 'loading',
    load: async (points) => {
      const mine = ++latest
      set({ status: 'loading' })
      const fake = import.meta.env.DEV ? await devWeather(points) : undefined
      const data = fake === undefined ? await loadWeather(points) : fake
      // Đổi khu giữa chừng thì chỉ nhận câu trả lời của lần hỏi sau cùng.
      if (mine === latest) set({ data, status: data ? 'ready' : 'none' })
    },
  }
})

/** Dự báo cho nơi ở và mọi vùng đến. Tự hỏi lại khi đổi khu hoặc có mạng trở lại. */
export function useWeather(home: Home | null, catalog: Catalog | null) {
  const online = useOnline()
  const load = useStore(weatherStore, (s) => s.load)
  const data = useStore(weatherStore, (s) => s.data)
  const status = useStore(weatherStore, (s) => s.status)
  // biome-ignore lint/correctness/useExhaustiveDependencies: có mạng trở lại thì hỏi lại
  useEffect(() => {
    if (home && catalog) void load(weatherPoints(home, catalog.dests))
  }, [home, catalog, online, load])
  const retry = () => {
    if (home && catalog) void load(weatherPoints(home, catalog.dests))
  }
  return { data, status, retry }
}
