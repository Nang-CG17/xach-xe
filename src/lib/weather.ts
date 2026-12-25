import type { LatLng, WeatherBrief } from '../types'
import { HOUR } from './time'

/** Dự báo theo giờ cho một điểm. */
export interface HourlySeries {
  lat: number
  lng: number
  /** Thời điểm đầu mỗi giờ, epoch ms. */
  time: number[]
  temp: number[]
  rainP: number[]
  rainMm: number[]
  code: number[]
  uv: number[]
}

export interface WeatherData {
  fetchedAt: number
  points: HourlySeries[]
}

/**
 * Khoá của một điểm, làm tròn tới 0,1 độ (khoảng 11 km). Ô dự báo cũng cỡ đó,
 * mà nơi ở của người dùng gửi đi chỉ còn là một vùng rộng.
 */
export function pointKey(p: LatLng): string {
  return `${p.lat.toFixed(1)},${p.lng.toFixed(1)}`
}

/** Gộp các điểm cùng ô để gọi ít hơn. */
export function dedupePoints(points: LatLng[]): LatLng[] {
  const seen = new Map<string, LatLng>()
  for (const p of points) {
    const k = pointKey(p)
    if (!seen.has(k)) seen.set(k, { lat: Number(p.lat.toFixed(1)), lng: Number(p.lng.toFixed(1)) })
  }
  return [...seen.values()]
}

export function covers(data: WeatherData, points: LatLng[]): boolean {
  const have = new Set(data.points.map(pointKey))
  return points.every((p) => have.has(pointKey(p)))
}

function nearestSeries(data: WeatherData, p: LatLng): HourlySeries | null {
  let best: HourlySeries | null = null
  let bestD = Infinity
  for (const s of data.points) {
    const d = (s.lat - p.lat) ** 2 + (s.lng - p.lng) ** 2
    if (d < bestD) {
      bestD = d
      best = s
    }
  }
  // Xa hơn khoảng 60 km thì thời tiết không còn đại diện được.
  if (best && Math.sqrt(bestD) > 0.55) return null
  return best
}

/** Tóm tắt thời tiết tại một điểm trong khoảng [from, to]. Null nếu ngoài tầm dự báo. */
export function briefAt(data: WeatherData | null, p: LatLng, from: number, to: number): WeatherBrief | null {
  if (!data) return null
  const s = nearestSeries(data, p)
  if (!s) return null
  let rainP = 0
  let rainMm = 0
  let tempMin = Infinity
  let tempMax = -Infinity
  let uvMax = 0
  let code = 0
  let n = 0
  for (let i = 0; i < s.time.length; i++) {
    const t = s.time[i]
    if (t + HOUR <= from || t >= to) continue
    n++
    rainP = Math.max(rainP, s.rainP[i])
    rainMm += s.rainMm[i]
    tempMin = Math.min(tempMin, s.temp[i])
    tempMax = Math.max(tempMax, s.temp[i])
    uvMax = Math.max(uvMax, s.uv[i])
    code = Math.max(code, s.code[i])
  }
  // Dự báo phải phủ quá nửa khung giờ, không thì coi như chưa có.
  if (n === 0 || n * HOUR < (to - from) / 2) return null
  return {
    rainP: Math.round(rainP),
    rainMm: Math.round(rainMm * 10) / 10,
    tempMin: Math.round(tempMin),
    tempMax: Math.round(tempMax),
    uvMax: Math.round(uvMax),
    code,
  }
}

export type Sky = 'clear' | 'cloud' | 'rain' | 'storm'

export function skyOf(w: WeatherBrief): Sky {
  if (w.code >= 95 || (w.rainP >= 70 && w.rainMm >= 8)) return 'storm'
  if (w.rainP >= 50) return 'rain'
  if (w.code >= 2 || w.rainP >= 25) return 'cloud'
  return 'clear'
}

/** Từ mức này thì nhắc mang áo mưa. */
export const RAIN_GEAR = 40
/** Chỉ số UV từ mức này thì nhắc che nắng. */
export const HIGH_UV = 8

/** Một câu mô tả thời tiết để hiện lên thẻ kèo. */
export function describe(w: WeatherBrief): string {
  const t = w.tempMin === w.tempMax ? `${w.tempMax}°` : `${w.tempMin} đến ${w.tempMax}°`
  if (w.rainP >= 20) return `${t}, mưa ${w.rainP}%`
  return w.tempMax >= 35 ? `${t}, nắng gắt` : `${t}, khô ráo`
}
