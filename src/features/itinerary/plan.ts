import { rideMinutes, roadKm } from '../../lib/geo'
import { isCamping, isHike } from '../../lib/hours'
import { DAY, HOUR, hourOf, startOfDay } from '../../lib/time'
import { HIGH_UV, RAIN_GEAR } from '../../lib/weather'
import type { Spot } from '../../store/catalog'
import type { Keo, SavedKeo, Stop, WeatherBrief } from '../../types'

type Spots = ReadonlyMap<string, Spot>

const SWIM = /bãi tắm|tắm biển|tắm suối|hồ bơi|thác(?!h)|công viên nước/

/** Đồ nên mang theo đúng kèo này, thứ quan trọng đứng trước. */
export function packing(keo: Keo, spots: Spots, weather: WeatherBrief | null): string[] {
  const places = keo.stops.flatMap((s) => spots.get(s.placeId) ?? [])
  const far = keo.kind !== 'city'
  const out: string[] = []
  if (weather && weather.rainP >= RAIN_GEAR) out.push('Áo mưa, bọc chống nước cho điện thoại')
  else if (!weather) out.push('Áo mưa, phòng khi trời đổi ý')
  if (weather && weather.uvMax >= HIGH_UV) out.push('Kem chống nắng, áo khoác, kính')
  if (places.some(isHike)) out.push('Giày bám tốt, ít nhất 1,5 lít nước mỗi người')
  if (places.some(isCamping)) out.push('Lều, đèn pin, thuốc chống muỗi')
  if (places.some((p) => p.tags.some((t) => SWIM.test(t)))) out.push('Đồ bơi và khăn')
  if (far) out.push('Giấy tờ xe, bằng lái, đổ đầy xăng', 'Nước uống, sạc dự phòng, ít tiền mặt')
  if (keo.kind === 'overnight') out.push('Căn cước để nhận phòng, đồ thay')
  return out
}

/** Các buổi ăn rơi vào giữa chuyến mà kèo không có quán nào, để nhắc ăn dọc đường. */
export function missingMeals(keo: Keo, spots: Spots): string[] {
  const out: string[] = []
  const lastDay = startOfDay(keo.end)
  for (let day = startOfDay(keo.start), n = 1; day <= lastDay; day = startOfDay(day + DAY + HOUR), n++) {
    const eaten = keo.stops
      .filter((s) => startOfDay(s.arrive) === day && spots.get(s.placeId)?.cat === 'food')
      .map((s) => hourOf(s.arrive))
    const from = Math.max(keo.start, day)
    const to = Math.min(keo.end, day + DAY)
    const covers = (h: number) => from <= day + (h - 0.5) * HOUR && to >= day + (h + 1) * HOUR
    const suffix = lastDay > startOfDay(keo.start) ? ` ngày ${n}` : ''
    if (covers(12) && !eaten.some((h) => h >= 10 && h < 15)) out.push(`bữa trưa${suffix}`)
    if (covers(19) && !eaten.some((h) => h >= 16.5)) out.push(`bữa tối${suffix}`)
  }
  return out
}

/** Tách các chặng theo ngày. */
export function byDay(stops: Stop[]): { day: number; stops: Stop[] }[] {
  const out: { day: number; stops: Stop[] }[] = []
  for (const s of stops) {
    const day = s.day ?? 1
    const cur = out.at(-1)
    if (cur?.day === day) cur.stops.push(s)
    else out.push({ day, stops: [s] })
  }
  return out
}

/** Mỗi kèo đã chốt nhận ra bằng mã kèo và giờ đi: cùng một nơi đi hai lần là hai kèo. */
export const planPath = (keo: Keo): string => `/lich-trinh/${encodeURIComponent(keo.id)}/${keo.start}`

export const isSame = (a: Keo, b: Keo): boolean => a.id === b.id && a.start === b.start

/** Các kèo đã chốt mà chưa đi xong, gần nhất đứng trước. */
export function upcoming(plans: SavedKeo[], now: number): Keo[] {
  const left = plans.filter((p) => p.status === 'planned' && p.keo.end > now).map((p) => p.keo)
  return left.sort((a, b) => a.start - b.start)
}

/** Số tiếng trống trước một chặng, đã trừ thời gian chạy xe từ chỗ trước. */
export function freeBefore(stops: Stop[], stop: Stop, spots: Spots): number {
  const prev = stops[stops.indexOf(stop) - 1]
  const [a, b] = [prev && spots.get(prev.placeId), spots.get(stop.placeId)]
  if (!prev || !a || !b) return 0
  const ride = rideMinutes(roadKm(a, b)) * 60_000
  return Math.max(0, (stop.arrive - prev.arrive - prev.stay * HOUR - ride) / HOUR)
}
