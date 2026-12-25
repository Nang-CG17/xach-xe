import { HOUR, startOfDay } from '../../lib/time'
import type { WeatherData } from '../../lib/weather'
import type { LatLng } from '../../types'

const KIND: Record<string, { rainP: number; temp: number; uv: number }> = {
  khô: { rainP: 5, temp: 29, uv: 5 },
  mưa: { rainP: 85, temp: 26, uv: 2 },
  'nắng gắt': { rainP: 0, temp: 37, uv: 11 },
}

/** Dự báo giả cho 3 ngày, mọi điểm như nhau. Tên lạ thì coi như chưa có dự báo. */
export function fakeWeather(kind: string, points: LatLng[], from: number): WeatherData | null {
  const w = KIND[kind]
  if (!w) return null
  const time = Array.from({ length: 72 }, (_, i) => startOfDay(from) + i * HOUR)
  const fill = (v: number) => time.map(() => v)
  return {
    fetchedAt: from,
    points: points.map(({ lat, lng }) => ({
      lat,
      lng,
      time,
      temp: fill(w.temp),
      rainP: fill(w.rainP),
      rainMm: fill(w.rainP > 50 ? 3 : 0),
      code: fill(w.rainP > 50 ? 61 : 1),
      uv: fill(w.uv),
    })),
  }
}

/** Epoch ms sang chuỗi của ô datetime-local, theo giờ máy. */
export function toLocal(ms: number): string {
  return new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function parseLocal(s: string): number {
  const ms = new Date(s).getTime()
  return Number.isNaN(ms) ? 0 : ms
}
