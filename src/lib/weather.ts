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

const CACHE_KEY = 'xachxe-weather-v1'
const TTL = 60 * 60_000

function pointKey(p: LatLng): string {
  return `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`
}

/** Gộp các điểm gần nhau (làm tròn 2 chữ số, khoảng 1 km) để gọi ít lần hơn. */
export function dedupePoints(points: LatLng[]): LatLng[] {
  const seen = new Map<string, LatLng>()
  for (const p of points) {
    const k = pointKey(p)
    if (!seen.has(k)) seen.set(k, { lat: Number(p.lat.toFixed(2)), lng: Number(p.lng.toFixed(2)) })
  }
  return [...seen.values()]
}

interface OpenMeteoLocation {
  latitude: number
  longitude: number
  hourly: {
    time: number[]
    temperature_2m: (number | null)[]
    precipitation_probability: (number | null)[]
    precipitation: (number | null)[]
    weather_code: (number | null)[]
    uv_index: (number | null)[]
  }
}

function readCache(): WeatherData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as WeatherData
  } catch {
    return null
  }
}

function covers(data: WeatherData, points: LatLng[]): boolean {
  const have = new Set(data.points.map((p) => pointKey(p)))
  return points.every((p) => have.has(pointKey(p)))
}

/**
 * Lấy dự báo 8 ngày cho nhiều điểm trong một lần gọi (Open-Meteo, miễn phí, không cần khóa).
 * Có lưu tạm 1 tiếng. Mất mạng thì trả về bản lưu cũ nếu còn dùng được, không thì null.
 */
export async function loadWeather(rawPoints: LatLng[], force = false): Promise<WeatherData | null> {
  const points = dedupePoints(rawPoints)
  const cached = typeof localStorage !== 'undefined' ? readCache() : null
  if (!force && cached && Date.now() - cached.fetchedAt < TTL && covers(cached, points)) return cached

  try {
    const url =
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${points.map((p) => p.lat).join(',')}` +
      `&longitude=${points.map((p) => p.lng).join(',')}` +
      '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,uv_index' +
      '&forecast_days=8&timeformat=unixtime&timezone=Asia%2FHo_Chi_Minh'
    const res = await fetch(url)
    if (!res.ok) throw new Error(`weather ${res.status}`)
    const json = (await res.json()) as OpenMeteoLocation | OpenMeteoLocation[]
    const list = Array.isArray(json) ? json : [json]
    const data: WeatherData = {
      fetchedAt: Date.now(),
      points: list.map((loc, i) => ({
        // Giữ toạ độ đã yêu cầu (API trả về toạ độ ô lưới gần nhất).
        lat: points[i].lat,
        lng: points[i].lng,
        time: loc.hourly.time.map((t) => t * 1000),
        temp: loc.hourly.temperature_2m.map((v) => v ?? 30),
        rainP: loc.hourly.precipitation_probability.map((v) => v ?? 0),
        rainMm: loc.hourly.precipitation.map((v) => v ?? 0),
        code: loc.hourly.weather_code.map((v) => v ?? 0),
        uv: loc.hourly.uv_index.map((v) => v ?? 0),
      })),
    }
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data))
    } catch {
      // Hết chỗ lưu thì thôi, vẫn dùng được trong phiên này.
    }
    return data
  } catch {
    // Bản cũ quá 12 tiếng thì dự báo theo giờ không còn đáng tin.
    if (cached && Date.now() - cached.fetchedAt < 12 * HOUR) return cached
    return null
  }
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
  if (n === 0) return null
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

/** Một câu mô tả thời tiết để hiện lên thẻ kèo. */
export function describe(w: WeatherBrief): string {
  const t = w.tempMin === w.tempMax ? `${w.tempMax}°` : `${w.tempMin}–${w.tempMax}°`
  if (w.rainP >= 70) return `${t}, dễ mưa (${w.rainP}%)`
  if (w.rainP >= 40) return `${t}, có thể mưa (${w.rainP}%)`
  if (w.rainP >= 20) return `${t}, ít khả năng mưa (${w.rainP}%)`
  return `${t}, khô ráo`
}
