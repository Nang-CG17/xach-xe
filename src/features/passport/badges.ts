import {
  Building2,
  CalendarHeart,
  Camera,
  Coffee,
  Footprints,
  Landmark,
  type LucideIcon,
  Moon,
  Mountain,
  PartyPopper,
  PenLine,
  Repeat,
  Shapes,
  Stamp,
  Sunrise,
  Trees,
  UtensilsCrossed,
} from 'lucide-react'
import { hourOf, weekKey } from '../../lib/time'
import type { Cat, Visit } from '../../types'
import { mostRepeated } from './visit'

export interface Badge {
  id: string
  name: string
  /** Làm gì để có. */
  how: string
  icon: LucideIcon
  need: number
  /** Đang được bao nhiêu trên need. */
  count: (visits: Visit[]) => number
}

const distinct = (visits: Visit[], key: (v: Visit) => string | null) =>
  new Set(visits.map(key).filter((k) => k !== null)).size
const placesOf = (cat: Cat) => (visits: Visit[]) =>
  distinct(
    visits.filter((v) => v.place.cat === cat),
    (v) => v.placeId,
  )
const isWeekend = (ms: number) => [0, 6].includes(new Date(ms).getDay())

export const BADGES: Badge[] = [
  { id: 'khai-truong', name: 'Khai trương', how: 'Đóng dấu đầu tiên', icon: Stamp, need: 1, count: (v) => v.length },
  {
    id: 'sanh-an',
    name: 'Sành ăn',
    how: 'Ăn ở 10 quán khác nhau',
    icon: UtensilsCrossed,
    need: 10,
    count: placesOf('food'),
  },
  {
    id: 'ghien-ca-phe',
    name: 'Ghiền cà phê',
    how: 'Ngồi 8 quán cà phê khác nhau',
    icon: Coffee,
    need: 8,
    count: placesOf('cafe'),
  },
  { id: 'me-cay', name: 'Mê cây cỏ', how: 'Tới 8 chỗ thiên nhiên', icon: Trees, need: 8, count: placesOf('nature') },
  {
    id: 'mot-van-hoa',
    name: 'Mọt văn hoá',
    how: 'Xem 8 chỗ văn hoá, lịch sử',
    icon: Landmark,
    need: 8,
    count: placesOf('culture'),
  },
  {
    id: 'do-mo-hoi',
    name: 'Đổ mồ hôi',
    how: 'Thử 5 chỗ vận động',
    icon: Footprints,
    need: 5,
    count: placesOf('activity'),
  },
  { id: 'ham-vui', name: 'Ham vui', how: 'Quậy ở 5 chỗ vui chơi', icon: PartyPopper, need: 5, count: placesOf('fun') },
  {
    id: 'du-mui',
    name: 'Đủ mùi đủ vị',
    how: 'Có dấu của cả 6 loại',
    icon: Shapes,
    need: 6,
    count: (v) => distinct(v, (x) => x.place.cat),
  },
  {
    id: 'cu-dem',
    name: 'Cú đêm',
    how: 'Đi chơi sau 21 giờ 3 lần',
    icon: Moon,
    need: 3,
    count: (v) => v.filter((x) => hourOf(x.at) >= 21 || hourOf(x.at) < 4).length,
  },
  {
    id: 'don-nang',
    name: 'Đón nắng',
    how: 'Tới nơi trước 7 giờ sáng 3 lần',
    icon: Sunrise,
    need: 3,
    count: (v) => v.filter((x) => hourOf(x.at) >= 4 && hourOf(x.at) < 7).length,
  },
  {
    id: 'phuot-thu',
    name: 'Phượt thủ',
    how: 'Chạy xe tới 3 vùng ngoài thành phố',
    icon: Mountain,
    need: 3,
    count: (v) => distinct(v, (x) => x.place.dest),
  },
  {
    id: 'nua-thanh-pho',
    name: 'Nửa thành phố',
    how: 'Có dấu ở 11 quận, huyện khác nhau',
    icon: Building2,
    need: 11,
    count: (v) => distinct(v, (x) => (x.place.region === 'hcm' ? x.place.area : null)),
  },
  {
    id: 'giu-ky-niem',
    name: 'Giữ kỷ niệm',
    how: 'Đính ảnh vào 5 dấu',
    icon: Camera,
    need: 5,
    count: (v) => v.filter((x) => x.hasPhoto).length,
  },
  {
    id: 'cay-but',
    name: 'Cây bút',
    how: 'Ghi chú cho 10 dấu',
    icon: PenLine,
    need: 10,
    count: (v) => v.filter((x) => x.note).length,
  },
  {
    id: 'khach-quen',
    name: 'Khách quen',
    how: 'Quay lại một chỗ tới lần thứ 3',
    icon: Repeat,
    need: 3,
    count: (v) => mostRepeated(v.map((x) => x.placeId)),
  },
  {
    id: 'cuoi-tuan',
    name: 'Cuối tuần không ở nhà',
    how: 'Đi chơi 8 cuối tuần khác nhau',
    icon: CalendarHeart,
    need: 8,
    count: (v) => distinct(v, (x) => (isWeekend(x.at) ? weekKey(x.at) : null)),
  },
]

export const isEarned = (b: Badge, visits: Visit[]): boolean => b.count(visits) >= b.need

/** Những huy hiệu có ở after mà before chưa có. */
export const newBadges = (before: Visit[], after: Visit[]): Badge[] =>
  BADGES.filter((b) => isEarned(b, after) && !isEarned(b, before))
