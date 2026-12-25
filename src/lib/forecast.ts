import type { LatLng } from '../types'
import { HOUR } from './time'
import { covers, dedupePoints, type HourlySeries, type WeatherData } from './weather'

const TTL = HOUR
/** Bản lưu cũ hơn mức này thì dự báo theo giờ không còn đáng tin. */
const STALE = 12 * HOUR
const TIMEOUT_MS = 8000
const CACHE_KEY = 'xachxe-weather-v2'

/** Những thứ nằm ngoài hàm thuần, đưa vào từ ngoài để test được. */
export interface ForecastDeps {
  now: number
  fetch: typeof fetch
  read: () => string | null
  write: (raw: string) => void
}

type Column = (number | null)[]

interface OpenMeteoLocation {
  hourly: {
    time: number[]
    temperature_2m: Column
    precipitation_probability: Column
    precipitation: Column
    weather_code: Column
    uv_index: Column
  }
}

/** Đổi câu trả lời của Open-Meteo sang dạng của app. Giờ nào thiếu nhiệt độ hoặc xác suất mưa thì bỏ giờ đó. */
export function parseForecast(json: OpenMeteoLocation | OpenMeteoLocation[], points: LatLng[]): HourlySeries[] {
  const list = Array.isArray(json) ? json : [json]
  return points.flatMap((p, i) => {
    const h = list[i]?.hourly
    if (!h) return []
    const s: HourlySeries = { lat: p.lat, lng: p.lng, time: [], temp: [], rainP: [], rainMm: [], code: [], uv: [] }
    h.time.forEach((t, j) => {
      const temp = h.temperature_2m[j]
      const rainP = h.precipitation_probability[j]
      if (temp == null || rainP == null) return
      s.time.push(t * 1000)
      s.temp.push(temp)
      s.rainP.push(rainP)
      s.rainMm.push(h.precipitation[j] ?? 0)
      s.code.push(h.weather_code[j] ?? 0)
      s.uv.push(h.uv_index[j] ?? 0)
    })
    return [s]
  })
}

export function forecastUrl(points: LatLng[]): string {
  return (
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${points.map((p) => p.lat).join(',')}` +
    `&longitude=${points.map((p) => p.lng).join(',')}` +
    '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,uv_index' +
    '&forecast_days=8&timeformat=unixtime&timezone=Asia%2FHo_Chi_Minh'
  )
}

function readCache(deps: ForecastDeps): WeatherData | null {
  try {
    const raw = deps.read()
    return raw ? (JSON.parse(raw) as WeatherData) : null
  } catch {
    return null
  }
}

/**
 * Dự báo 8 ngày cho nhiều điểm trong một lần gọi (Open-Meteo, miễn phí, không cần khoá).
 * Mất mạng hay quá giờ chờ thì dùng bản lưu dưới 12 tiếng, không có thì null.
 */
export async function loadWeather(
  rawPoints: LatLng[],
  deps: ForecastDeps = browserDeps(),
  force = false,
): Promise<WeatherData | null> {
  const points = dedupePoints(rawPoints)
  const cached = readCache(deps)
  const age = cached ? deps.now - cached.fetchedAt : Number.POSITIVE_INFINITY
  if (!force && cached && age < TTL && covers(cached, points)) return cached
  try {
    const res = await deps.fetch(forecastUrl(points), { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`weather ${res.status}`)
    const data: WeatherData = { fetchedAt: deps.now, points: parseForecast(await res.json(), points) }
    try {
      deps.write(JSON.stringify(data))
    } catch {
      // Hết chỗ lưu thì thôi, vẫn dùng được trong phiên này.
    }
    return data
  } catch {
    return cached && age < STALE ? cached : null
  }
}

function browserDeps(): ForecastDeps {
  return {
    now: Date.now(),
    fetch: window.fetch.bind(window),
    read: () => localStorage.getItem(CACHE_KEY),
    write: (raw) => localStorage.setItem(CACHE_KEY, raw),
  }
}
