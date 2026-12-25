import { roadKm } from '../../lib/geo'
import { DAY, weekKey } from '../../lib/time'
import type { UserData } from '../../store/data'
import type { Keo, Place, Visit } from '../../types'
import { type Badge, newBadges } from './badges'
import { isWeekDone } from './challenge'
import { type Level, levelOf, totalPoints } from './level'
import { snapshot } from './visit'

/** Một chỗ sắp đóng dấu, người dùng đã điền xong. */
export interface Entry {
  place: Place
  at: number
  rating: number
  note: string
  hasPhoto: boolean
}

export interface Gain {
  points: number
  badges: Badge[]
  /** Cấp mới, null khi chưa lên cấp. */
  level: Level | null
  /** Vừa xong thử thách của tuần này. */
  challenge: boolean
}

type Personal = Pick<UserData, 'visits' | 'challenges' | 'wishlist' | 'plans' | 'home'>
type Patch = Pick<UserData, 'visits' | 'challenges' | 'wishlist' | 'plans'>

/** Mã dấu theo thời điểm bấm lưu, cùng một lần lưu thì khác nhau ở số thứ tự. */
export const visitId = (now: number, i: number): string => `v-${now.toString(36)}-${i}`

/** Đóng dấu một hay nhiều chỗ cùng lúc. keo: kèo vừa đi xong, để khỏi nhắc nữa. */
export function stampAll(
  { visits, challenges, wishlist, plans, home }: Personal,
  entries: Entry[],
  now: number,
  keo: Keo | null = null,
): { patch: Patch; gain: Gain } {
  const fresh = entries.map(
    ({ place, at, rating, note, hasPhoto }, i): Visit => ({
      id: visitId(now, i),
      placeId: place.id,
      at,
      rating,
      note: note.trim(),
      hasPhoto,
      place: snapshot(place),
      km: home ? Math.round(roadKm(home, place) * 10) / 10 : null,
    }),
  )
  const after = [...fresh, ...visits]
  // Dấu ghi lùi ngày thì tính cho tuần của ngày đó.
  const weeks = new Map(fresh.map((v) => [weekKey(v.at), v.at]))
  const done = [...weeks].filter(([week, at]) => !challenges.includes(week) && isWeekDone(after, at)).map(([w]) => w)
  const nextChallenges = [...challenges, ...done]
  const before = totalPoints(visits, challenges.length)
  const total = totalPoints(after, nextChallenges.length)
  const [from, to] = [levelOf(before), levelOf(total)]
  const been = new Set(fresh.map((v) => v.placeId))
  return {
    patch: {
      visits: after,
      challenges: nextChallenges,
      wishlist: wishlist.filter((id) => !been.has(id)),
      plans: plans.map((p) => (keo && p.keo.id === keo.id && p.keo.start === keo.start ? { ...p, status: 'done' } : p)),
    },
    gain: {
      points: total - before,
      badges: newBadges(visits, after),
      level: to.rank > from.rank ? to : null,
      challenge: done.includes(weekKey(now)),
    },
  }
}

/** Quá lâu rồi thì thôi, nhắc hoài thành phiền. */
const ASK_FOR = 30 * DAY

/** Các kèo đã qua giờ về mà chưa biết có đi không, mới nhất đứng trước. */
export function toConfirm(plans: UserData['plans'], now: number): Keo[] {
  return plans
    .filter((p) => p.status === 'planned' && p.keo.end <= now && now - p.keo.end < ASK_FOR)
    .map((p) => p.keo)
    .sort((a, b) => b.end - a.end)
}
