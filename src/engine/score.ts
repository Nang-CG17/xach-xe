import { hoursFor, isOpenAt } from '../lib/hours'
import { queryScore } from '../lib/query'
import { DAY, fmtKm, HOUR, hourOf, SLOT_LABEL, slotDistance, slotOf } from '../lib/time'
import { briefAt } from '../lib/weather'
import type { Ask, Cat, Place, Slot, Vibe, WeatherBrief } from '../types'
import type { Prep } from './context'

export interface Reason {
  w: number
  text: string
}

export interface Scored {
  score: number
  reasons: Reason[]
  weather: WeatherBrief | null
}

/** Từ mức này trở lên thì coi là trời mưa: kèo đầu không được ở ngoài trời. */
export const RAINY = 50
/** Chỗ chấm từ 4 sao được gợi ý lại sau từng này ngày. */
export const REVISIT_DAYS = 45

const MOOD_CAT: Partial<Record<Vibe, Cat[]>> = {
  'an-uong': ['food', 'cafe'],
  'thien-nhien': ['nature'],
  'van-hoa': ['culture'],
  'nao-nhiet': ['fun'],
  chill: ['cafe'],
}

export const VIBE_LABEL: Record<Vibe, string> = {
  chill: 'thư giãn',
  'lang-man': 'lãng mạn',
  'van-dong': 'vận động',
  'kham-pha': 'khám phá',
  'an-uong': 'ăn uống',
  'song-ao': 'sống ảo',
  'yen-tinh': 'yên tĩnh',
  'nao-nhiet': 'náo nhiệt',
  'thien-nhien': 'thiên nhiên',
  'van-hoa': 'văn hoá',
  'mao-hiem': 'mạo hiểm',
  'ngam-canh': 'ngắm cảnh',
}

/** Độ nặng của lý do "đang có sự kiện". */
export const EVENT_W = 13

/** Một phần điểm: cộng trừ bao nhiêu và lý do nói cho người dùng, nếu đáng nói. */
type Part = [delta: number, reason?: Reason]

const SPECIAL: Slot[] = ['sang-som', 'hoang-hon', 'toi', 'khuya']

function slotPart(p: Place, arrive: number): Part {
  if (p.best.length === 0) return [0]
  const slot = slotOf(arrive)
  const d = Math.min(...p.best.map((b) => slotDistance(b, slot)))
  // Bình minh, hoàng hôn, buổi tối mới đáng khoe. "Hợp buổi sáng" thì chỗ nào cũng hợp, chỉ nói khi hết chuyện.
  const special = SPECIAL.includes(slot) && p.cat !== 'food'
  if (d === 0) {
    return [14, special ? { w: 9, text: `Đẹp nhất ${SLOT_LABEL[slot]}` } : { w: 2, text: `Hợp đi ${SLOT_LABEL[slot]}` }]
  }
  return [d === 1 ? 4 : -6 - d * 2]
}

/** Từ giờ này nắng dịu, ra ngoài trời được. */
export const COOL_HOUR = 15.5
const isMidday = (h: number) => h >= 10 && h < COOL_HOUR

/** Phơi giữa mưa to hoặc nắng 35 độ: không đáng ghép thêm vào kèo, dù những thứ khác có hợp. */
export function isHarsh(p: Place, arrive: number, w: WeatherBrief | null): boolean {
  if (!w || p.indoor !== false) return false
  return w.rainP >= 70 || (isMidday(hourOf(arrive)) && w.tempMax >= 35)
}

function weatherPart(p: Place, arrive: number, w: WeatherBrief | null): Part {
  const h = hourOf(arrive)
  const midday = isMidday(h)
  const outdoor = p.indoor === false ? 1 : p.indoor === 'mixed' ? 0.5 : 0
  // Chưa có dự báo thì vẫn né phơi nắng lúc đứng bóng.
  if (!w) return [outdoor > 0 && h >= 11 && h < 14 ? -8 * outdoor : 0]
  if (outdoor === 0) {
    if (w.rainP >= RAINY) return [14, { w: 10, text: `Dễ mưa (${w.rainP}%) nhưng chỗ này có mái che` }]
    if (midday && w.tempMax >= 34) return [8, { w: 6, text: `Trốn nắng ${w.tempMax}° trong nhà` }]
    return [0]
  }
  let s = 0
  if (w.rainP >= 70) s -= 45
  else if (w.rainP >= RAINY) s -= 28
  else if (w.rainP >= 30) s -= 10
  else if (w.rainP < 15) s += 6
  // Nắng 35 độ trở lên thì phơi ngoài trời cũng mệt như dính mưa.
  if (midday && w.tempMax >= 35) s -= 40
  else if (midday && w.uvMax >= 10) s -= 14
  else if (midday && (w.tempMax >= 33 || w.uvMax >= 8)) s -= 7
  const dry = w.rainP < 15 && outdoor === 1
  return [s * outdoor, dry ? { w: 7, text: `Trời khô ráo, mưa chỉ ${w.rainP}%` } : undefined]
}

function moodPart(p: Place, moods: Vibe[]): Part {
  const kind = p.vibes
    .slice(0, 2)
    .map((v) => VIBE_LABEL[v])
    .join(', ')
  const plain = (w: number): Reason | undefined => (kind ? { w, text: `Hợp kiểu ${kind}` } : undefined)
  if (moods.length === 0) return [0, plain(5)]
  const hit = moods.filter((m) => p.vibes.includes(m) || MOOD_CAT[m]?.includes(p.cat))
  if (hit.length === 0) return [-14, plain(1)]
  const text = `Hợp tâm trạng: ${hit.map((v) => VIBE_LABEL[v]).join(', ')}`
  return [Math.min(34, hit.length * 16), { w: 8, text }]
}

const AFTER_DARK: Slot[] = ['hoang-hon', 'toi', 'khuya']

/** Chỗ vắng chỉ hợp ban ngày mà tới lúc trời tối: đường rừng, vườn cây. Không an toàn nên không tự gợi ý. */
export function isLonelyDark(p: Place, arrive: number): boolean {
  if (p.indoor !== false || p.cat !== 'nature' || p.best.length === 0) return false
  const h = hourOf(arrive)
  return (h >= 18.25 || h < 4.5) && !p.best.some((b) => AFTER_DARK.includes(b))
}

/** Khuya mà ra công viên, bờ kè vắng thì không vui cũng không an toàn. */
function darkPart(p: Place, arrive: number): Part {
  if (p.indoor !== false || p.cat === 'food') return [0]
  const h = hourOf(arrive)
  const late = (h >= 23 || h < 4.5) && !p.best.includes('khuya')
  return [late || isLonelyDark(p, arrive) ? -45 : 0]
}

function budgetPart(p: Place, budget: number | null): Part {
  if (budget === null || !p.cost) return [0]
  if (p.cost[0] > budget) return [-60]
  return [p.cost[1] <= budget ? 4 : -4]
}

function historyPart(p: Place, P: Prep): Part {
  const v = P.visited.get(p.id)
  if (!v) return [0, p.custom || P.visited.size === 0 ? undefined : { w: 2, text: 'Bạn chưa tới lần nào' }]
  const days = (P.ctx.now - v.lastAt) / DAY
  if (v.lastRating >= 4 && days > REVISIT_DAYS) return [-8, { w: 3, text: 'Chỗ quen bạn từng chấm cao' }]
  // Đi rồi mà chưa tới lúc quay lại, hoặc không ưng: gần như không bao giờ hiện nữa.
  return [-200]
}

function seasonPart(p: Place, arrive: number): Part {
  if (!p.months) return [0]
  const m = new Date(arrive).getMonth() + 1
  return p.months.includes(m) ? [10, { w: 7, text: 'Đang đúng mùa đẹp' }] : [-18]
}

/** Chấm một chỗ cho một giờ tới nơi cụ thể. Null nếu lúc đó không vào được. */
export function scorePlace(
  p: Place,
  arrive: number,
  stay: number,
  ask: Ask,
  P: Prep,
  distance?: { km: number; weight: number },
): Scored | null {
  if (!isOpenAt(p, arrive, stay)) return null
  const event = P.events.get(p.id)
  if (event && (arrive < event.from || arrive >= event.to)) return null

  const weather = briefAt(P.ctx.weather, p, arrive, arrive + stay * HOUR)
  const qs = queryScore(p, P.q)
  const parts: Part[] = [
    slotPart(p, arrive),
    darkPart(p, arrive),
    weatherPart(p, arrive, weather),
    moodPart(p, ask.moods),
    [p.who.includes(ask.who) ? 8 : -12],
    budgetPart(p, ask.budget ?? P.q.budget),
    historyPart(p, P),
    seasonPart(p, arrive),
    [qs, qs >= 20 ? { w: 12, text: 'Khớp với điều bạn gõ' } : undefined],
  ]
  if (P.wish.has(p.id)) parts.push([22, { w: 11, text: 'Bạn đã lưu muốn đi' }])
  else if (p.custom) parts.push([14, { w: 10, text: 'Chỗ bạn tự thêm' }])
  if (event) parts.push([26, { w: EVENT_W, text: eventReason(event.end, arrive) }])
  // Không rõ giờ mở cửa thì vẫn gợi ý, nhưng nhường chỗ đã biết giờ.
  if (!hoursFor(p).sure) parts.push([-5])
  if (distance) {
    const { km, weight } = distance
    parts.push([-Math.max(0, km - 4) * weight, km <= 5 ? { w: 4, text: `Gần nhà, chỉ ${fmtKm(km)}` } : undefined])
  }

  let score = 50 + P.rng() * 14 - 7
  const reasons: Reason[] = []
  for (const [delta, reason] of parts) {
    score += delta
    if (reason) reasons.push(reason)
  }
  return { score, reasons, weather }
}

function eventReason(end: string, arrive: number): string {
  const [, m = 1, d = 1] = end.split('-').map(Number)
  const at = new Date(arrive)
  if (at.getDate() === d && at.getMonth() + 1 === m) return 'Hôm đó là ngày cuối, qua là hết'
  return `Chỉ có tới ${d}/${m}`
}

export function topReasons(reasons: Reason[], n = 5): string[] {
  const sorted = [...reasons].sort((a, b) => b.w - a.w).map((r) => r.text)
  return [...new Set(sorted)].slice(0, n)
}

/** Cả kèo vượt ngân sách: giá thấp nhất đã vượt thì gần như loại, giá thường gặp vượt thì lùi xuống. */
export function overBudget(cost: [number, number] | null, budget: number | null): number {
  if (budget === null || !cost) return 0
  if (cost[0] > budget) return -60
  return (cost[0] + cost[1]) / 2 > budget ? -25 : 0
}

/** Tổng chi phí của những chỗ đã rõ giá. Null nếu không chỗ nào rõ. */
export function sumCost(places: Pick<Place, 'cost'>[]): [number, number] | null {
  const known = places.flatMap((p) => (p.cost ? [p.cost] : []))
  const hi = known.reduce((a, c) => a + c[1], 0)
  // Vài chỗ miễn phí cộng một quán chưa rõ giá thì cả kèo là chưa rõ giá, không phải miễn phí.
  if (known.length === 0 || (hi === 0 && known.length < places.length)) return null
  return [known.reduce((a, c) => a + c[0], 0), hi]
}

export const countUnpriced = (places: Pick<Place, 'cost'>[]): number => places.filter((p) => p.cost === null).length
