import { roadKm } from '../../lib/geo'
import { DAY, startOfDay, weekKey } from '../../lib/time'
import type { UserData } from '../../store/data'
import type { Keo, Place, Stop, Visit } from '../../types'
import { type Badge, newBadges } from './badges'
import { settleWeeks } from './challenge'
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
  const nextChallenges = settleWeeks(
    challenges,
    visits,
    after,
    fresh.map((v) => v.at),
  )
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
      challenge: nextChallenges.includes(weekKey(now)) && !challenges.includes(weekKey(now)),
    },
  }
}

/** Quá lâu rồi thì thôi, nhắc hoài thành phiền. */
const ASK_FOR = 30 * DAY

/** Dấu đã có của chỗ này trong cùng ngày. Một chỗ một ngày một dấu, để bấm nhầm hai lần không thành khách quen. */
export const sameDay = (visits: Visit[], placeId: string, at: number): Visit | undefined =>
  visits.find((v) => v.placeId === placeId && startOfDay(v.at) === startOfDay(at))

/** Các chặng còn đóng dấu được: chưa có dấu hôm đó và chỗ vẫn còn trong app. */
export const stampable = (keo: Keo, visits: Visit[], known: (id: string) => boolean): Stop[] =>
  keo.stops.filter((s) => known(s.placeId) && !sameDay(visits, s.placeId, s.arrive))

/** Các kèo đã qua giờ về mà chưa biết có đi không, mới nhất đứng trước. */
export function toConfirm(
  { plans, visits }: Pick<UserData, 'plans' | 'visits'>,
  now: number,
  known: (id: string) => boolean,
): Keo[] {
  return plans
    .filter((p) => p.status === 'planned' && p.keo.end <= now && now - p.keo.end < ASK_FOR)
    .map((p) => p.keo)
    .filter((k) => stampable(k, visits, known).length > 0)
    .sort((a, b) => b.end - a.end)
}

/** Ngày người dùng tự chọn có gì sai không. */
export function dateProblem(at: number, now: number): string | null {
  // Đồng hồ máy có thể vừa được chỉnh lùi vài giây.
  if (at > now + 60_000) return 'Ngày giờ này chưa tới, coi lại nha.'
  if (new Date(at).getFullYear() < 2000) return 'Năm này xa quá, coi lại nha.'
  return null
}

type Book = Pick<UserData, 'visits' | 'challenges'>

/** Sửa một dấu. Thêm ghi chú hay ảnh cũng có thể làm xong thử thách của tuần đó. */
export function editVisit({ visits, challenges }: Book, next: Visit): Book {
  const after = visits.map((v) => (v.id === next.id ? next : v))
  return { visits: after, challenges: settleWeeks(challenges, visits, after, [next.at]) }
}

/** Xoá một dấu, kéo theo điểm thử thách nếu tuần đó nhờ nó mới xong. */
export function removeVisit({ visits, challenges }: Book, gone: Visit): Book {
  const after = visits.filter((v) => v.id !== gone.id)
  return { visits: after, challenges: settleWeeks(challenges, visits, after, [gone.at]) }
}
