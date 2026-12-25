import { DAY, HOUR, hourOf, startOfDay, weekKey, weekStart } from '../../lib/time'
import type { Cat, Visit } from '../../types'
import { mostRepeated } from './visit'

export interface Challenge {
  id: string
  text: string
  /** week: các dấu trong tuần này. before: mọi dấu trước tuần này. */
  done: (week: Visit[], before: Visit[]) => boolean
}

const anyCat = (cat: Cat) => (week: Visit[]) => week.some((v) => v.place.cat === cat)
const anyHour = (from: number, to: number) => (week: Visit[]) =>
  week.some((v) => hourOf(v.at) >= from && hourOf(v.at) < to)
const isNew = (v: Visit, before: Visit[], key: (v: Visit) => string) => !before.some((b) => key(b) === key(v))

/** Nhẹ nhàng, làm được trong một buổi. Tuần không làm cũng chẳng mất gì. */
export const CHALLENGES: Challenge[] = [
  {
    id: 'cho-moi',
    text: 'Tới một chỗ bạn chưa đóng dấu bao giờ',
    done: (w, b) => w.some((v) => isNew(v, b, (x) => x.placeId)),
  },
  { id: 'binh-minh', text: 'Ra khỏi nhà sớm: đóng một dấu trước 8 giờ sáng', done: anyHour(4, 8) },
  { id: 'ca-phe', text: 'Ngồi một quán cà phê, cất điện thoại nửa tiếng', done: anyCat('cafe') },
  {
    id: 'khu-moi',
    text: 'Ghé một quận, huyện bạn chưa có dấu',
    done: (w, b) => w.some((v) => isNew(v, b, (x) => x.place.area)),
  },
  { id: 'van-hoa', text: 'Xem một bảo tàng, ngôi chùa hay chỗ có lịch sử', done: anyCat('culture') },
  { id: 'hoang-hon', text: 'Ngắm hoàng hôn: đóng một dấu từ 16:30 đến 18:30', done: anyHour(16.5, 18.5) },
  { id: 'hai-cho', text: 'Đi hai chỗ trong cùng một ngày', done: (w) => mostInADay(w) >= 2 },
  { id: 'chup-anh', text: 'Đóng một dấu có đính ảnh', done: (w) => w.some((v) => v.hasPhoto) },
  { id: 'van-dong', text: 'Đổ mồ hôi ở một chỗ vận động', done: anyCat('activity') },
  { id: 'ghi-chu', text: 'Viết vài dòng cho một chỗ vừa tới', done: (w) => w.some((v) => v.note.length >= 20) },
  { id: 'mon-ngon', text: 'Ăn một món ở quán có trong app', done: anyCat('food') },
  { id: 'buoi-toi', text: 'Đi dạo buổi tối: đóng một dấu sau 19 giờ', done: anyHour(19, 24) },
  { id: 'cay-xanh', text: 'Tìm một chỗ nhiều cây để thở', done: anyCat('nature') },
  { id: 'xa-nha', text: 'Chạy tới một chỗ cách khu bạn ở hơn 10 km', done: (w) => w.some((v) => (v.km ?? 0) > 10) },
  {
    id: 'gan-nha',
    text: 'Khám phá một chỗ trong vòng 3 km quanh nhà',
    done: (w) => w.some((v) => v.km !== null && v.km <= 3),
  },
  { id: 'nam-sao', text: 'Tìm ra một chỗ đáng chấm 5 sao', done: (w) => w.some((v) => v.rating === 5) },
  { id: 'vui-choi', text: 'Quậy một bữa ở chỗ vui chơi', done: anyCat('fun') },
  {
    id: 'cho-quen',
    text: 'Quay lại một chỗ cũ mà bạn thích',
    done: (w, b) => w.some((v) => !isNew(v, b, (x) => x.placeId)),
  },
  {
    id: 'hai-loai',
    text: 'Đóng dấu hai loại chỗ khác nhau',
    done: (w) => new Set(w.map((v) => v.place.cat)).size >= 2,
  },
  {
    id: 'ngay-thuong',
    text: 'Trốn đi chơi một ngày trong tuần, từ thứ 2 đến thứ 6',
    done: (w) => w.some((v) => ![0, 6].includes(new Date(v.at).getDay())),
  },
]

function mostInADay(week: Visit[]): number {
  const pairs = new Set(week.map((v) => `${startOfDay(v.at)} ${v.placeId}`))
  return mostRepeated([...pairs].map((k) => k.split(' ')[0] ?? ''))
}

/** Thử thách của tuần chứa thời điểm này. Bước nhảy 7 nguyên tố cùng nhau với 20 nên 20 tuần liền không trùng. */
export function challengeOf(now: number): Challenge {
  // Cộng nửa ngày để đổi giờ mùa hè ở nơi khác không làm lệch số tuần.
  const week = Math.floor((weekStart(now) + 12 * HOUR) / (7 * DAY))
  const c = CHALLENGES[(((week * 7) % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length]
  if (!c) throw new Error('Thiếu thử thách')
  return c
}

/** Tuần chứa thời điểm này đã làm xong thử thách chưa. */
export function isWeekDone(visits: Visit[], now: number): boolean {
  const key = weekKey(now)
  const from = weekStart(now)
  return challengeOf(now).done(
    visits.filter((v) => weekKey(v.at) === key),
    visits.filter((v) => v.at < from),
  )
}

/**
 * Các tuần đã xong thử thách sau khi thêm, sửa hay xoá dấu ở những thời điểm này. Tuần cũ mà luật bây giờ
 * không giải thích được (bộ thử thách từng đổi) thì giữ nguyên.
 */
export function settleWeeks(done: string[], before: Visit[], after: Visit[], times: number[]): string[] {
  let out = done
  for (const [week, at] of new Map(times.map((t) => [weekKey(t), t]))) {
    const now = isWeekDone(after, at)
    if (now && !out.includes(week)) out = [...out, week]
    else if (!now && isWeekDone(before, at)) out = out.filter((w) => w !== week)
  }
  return out
}
