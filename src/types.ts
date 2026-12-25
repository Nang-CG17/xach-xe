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
  /** Ngày nghỉ cố định trong tuần, 0 là Chủ nhật. [] là mở cả tuần, null là chưa rõ. */
  closedDays: number[] | null
  /** exact: đã đối chiếu với nguồn ngoài, lệch dưới 300 m. approx: chỉ chắc đúng quận, huyện. */
  geo: 'exact' | 'approx'
  /** Thời điểm của thông tin ở src, dạng YYYY hoặc YYYY-MM. */
  srcDate: string | null
  checkedAt: string | null
  /** Ngày phát hiện đã đóng cửa hẳn. Vẫn giữ trong dữ liệu để link cũ và hộ chiếu mở được. */
  closed: string | null
  /** Nằm trên đường tới vùng đến, không ở trong vùng. */
  onRoute?: boolean
  /** Chỗ người dùng tự thêm trên máy mình. */
  custom?: boolean
}

export type Access = 'moto' | 'boat' | 'transit'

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
  /** moto: chạy xe máy tới được. boat: phải qua biển. transit: có đường bộ nhưng nên đi xe khách, tàu hoả. */
  access: Access
  /** Nguồn của motoNote, rỗng là chưa xác nhận. */
  motoSrc: string[]
  checkedAt: string | null
}

/** Sự kiện có ngày. Ngày dạng YYYY-MM-DD theo giờ Việt Nam, tính cả ngày cuối. */
export interface PlaceEvent
  extends Omit<Place, 'best' | 'months' | 'closedDays' | 'geo' | 'srcDate' | 'closed' | 'onRoute' | 'custom'> {
  start: string
  end: string
  placeId: string | null
  /** false: ngày chưa công bố chính thức. */
  sure: boolean
}

/** Một file trong public/data/. */
export interface DataFile<T> {
  version: 2
  updatedAt: string
  items: T[]
}

/** Một dòng trong mục "Mới tuần này". */
export interface NewsItem {
  /** Mã địa điểm, sự kiện hoặc vùng. */
  id: string
  kind: 'new' | 'event' | 'closed' | 'changed'
  /** Nói ngắn cho người dùng: có gì mới, đổi gì. */
  text: string
}

/** Một lần cập nhật dữ liệu có thứ đáng kể. Nằm trong public/data/news.json, mới nhất trước. */
export interface NewsWeek {
  date: string
  items: NewsItem[]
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
  /** Tổng giá những chỗ đã biết. Null khi chưa biết giá chỗ nào đáng kể. */
  cost: [number, number] | null
  /** Số chỗ chưa rõ giá nên chưa tính vào cost. */
  unpriced: number
  weather: WeatherBrief | null
  reasons: string[]
  score: number
}

export interface Visit {
  id: string
  placeId: string
  /** Lúc tới nơi, epoch ms. */
  at: number
  /** 1 đến 5. */
  rating: number
  note: string
  hasPhoto: boolean
  /** Bản chụp lúc đóng dấu, để chỗ bị gỡ khỏi kho rồi hộ chiếu vẫn đọc được. */
  place: Pick<Place, 'name' | 'cat' | 'area' | 'region' | 'dest' | 'lat' | 'lng'>
  /** Quãng một chiều từ khu mình ở lúc đó (km), null khi chưa chọn khu. */
  km: number | null
}

export interface SavedKeo {
  keo: Keo
  savedAt: number
  status: 'planned' | 'done' | 'skipped'
}
