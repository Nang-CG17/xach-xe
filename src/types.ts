export type Cat = 'cafe' | 'food' | 'nature' | 'activity' | 'culture' | 'fun'

export type Vibe =
  | 'chill'
  | 'lang-man'
  | 'van-dong'
  | 'kham-pha'
  | 'an-uong'
  | 'song-ao'
  | 'yen-tinh'
  | 'nao-nhiet'
  | 'thien-nhien'
  | 'van-hoa'
  | 'mao-hiem'
  | 'ngam-canh'

export type Who = 'solo' | 'doi' | 'ban' | 'gia-dinh'

export type Slot = 'sang-som' | 'sang' | 'trua' | 'chieu' | 'hoang-hon' | 'toi' | 'khuya'

export type Region = 'hcm' | 'near' | 'far'

export interface Place {
  id: string
  name: string
  cat: Cat
  tags: string[]
  area: string
  region: Region
  dest: string | null
  address: string | null
  lat: number
  lng: number
  desc: string
  hours: string | null
  open: [number, number] | null
  best: Slot[]
  dur: number
  cost: [number, number] | null
  indoor: boolean | 'mixed'
  vibes: Vibe[]
  who: Who[]
  months: number[] | null
  tips: string | null
  src?: string | null
  custom?: boolean
}

export interface Destination {
  id: string
  name: string
  region: 'near' | 'far'
  lat: number
  lng: number
  km: number
  rideH: number
  desc: string
  months: number[] | null
  motoNote: string | null
  stayNote: string | null
}

/** Rảnh bao lâu. */
export type Span = 'short' | 'half' | 'day' | 'overnight'

export interface LatLng {
  lat: number
  lng: number
}

export interface Home extends LatLng {
  label: string
}

/** Yêu cầu bốc kèo. */
export interface Ask {
  span: Span
  /** Thời điểm xuất phát, epoch ms. */
  start: number
  who: Who
  moods: Vibe[]
  /** Ngân sách tối đa mỗi người (nghìn đồng), null = không giới hạn. */
  budget: number | null
  text: string
}

export interface Stop {
  placeId: string
  /** Giờ tới nơi, epoch ms. */
  arrive: number
  /** Thời gian ở lại, tính bằng giờ. */
  stay: number
  /** Ngày thứ mấy của chuyến đi (chỉ dùng cho kèo qua đêm). */
  day?: 1 | 2
}

export type KeoKind = 'city' | 'trip' | 'overnight'

export interface WeatherBrief {
  /** Xác suất mưa cao nhất trong khung giờ đi chơi (%). */
  rainP: number
  /** Tổng lượng mưa dự báo (mm). */
  rainMm: number
  tempMin: number
  tempMax: number
  uvMax: number
  code: number
}

export interface Keo {
  id: string
  kind: KeoKind
  destId: string | null
  title: string
  subtitle: string
  stops: Stop[]
  start: number
  end: number
  /** Tổng quãng đường cả đi lẫn về (km). */
  km: number
  /** Tổng thời gian ngồi trên xe (phút). */
  rideMin: number
  cost: [number, number] | null
  weather: WeatherBrief | null
  reasons: string[]
  score: number
}

export interface Visit {
  id: string
  placeId: string
  at: number
  rating: number
  note: string
  hasPhoto: boolean
}

export interface SavedKeo {
  keo: Keo
  savedAt: number
  status: 'planned' | 'done' | 'skipped'
}
