import { HOUR } from '../lib/time'
import type { WeatherData } from '../lib/weather'
import type { Ask, Destination, LatLng, Place, Visit } from '../types'
import type { Ctx } from './context'

/** 26/12/2026 là thứ 7. */
export const at = (hour: number, day = 26, month = 12, year = 2026): number =>
  new Date(year, month - 1, day, Math.floor(hour), Math.round((hour % 1) * 60)).getTime()

export const HOME = { label: 'Quận 1', lat: 10.7757, lng: 106.7004 }

export const makePlace = (id: string, over: Partial<Place> = {}): Place => ({
  id,
  name: id,
  cat: 'cafe',
  tags: ['a'],
  area: 'Quận 1',
  region: 'hcm',
  dest: null,
  address: null,
  lat: HOME.lat,
  lng: HOME.lng,
  desc: '',
  hours: '00:00-24:00',
  open: [0, 24],
  best: ['chieu'],
  dur: 1,
  cost: [50, 50],
  indoor: true,
  vibes: ['chill'],
  who: ['solo', 'doi', 'ban', 'gia-dinh'],
  months: null,
  tips: null,
  closedDays: [],
  geo: 'exact',
  srcDate: null,
  checkedAt: null,
  closed: null,
  ...over,
})

export const makeDest = (id: string, over: Partial<Destination> = {}): Destination => ({
  id,
  name: id,
  region: 'near',
  lat: 10.35,
  lng: 107.08,
  km: 95,
  rideH: 2.5,
  desc: '',
  months: null,
  motoNote: null,
  stayNote: null,
  access: 'moto',
  motoSrc: [],
  checkedAt: null,
  ...over,
})

export const makeAsk = (over: Partial<Ask> = {}): Ask => ({
  span: 'short',
  start: at(14.5),
  who: 'doi',
  moods: [],
  budget: null,
  text: '',
  ...over,
})

export const makeCtx = (over: Partial<Ctx> = {}): Ctx => ({
  places: [],
  dests: [],
  events: [],
  home: HOME,
  weather: null,
  visits: [],
  wishlist: [],
  hidden: [],
  seen: [],
  now: at(9),
  ...over,
})

/** Dự báo giả: cùng một kiểu thời tiết cho mọi điểm trong 3 ngày kể từ nửa đêm. */
export function makeWeather(
  points: LatLng[],
  from: number,
  w: { rainP: number; temp?: number; uv?: number },
): WeatherData {
  const midnight = new Date(from).setHours(0, 0, 0, 0)
  const time = Array.from({ length: 72 }, (_, i) => midnight + i * HOUR)
  return {
    fetchedAt: from,
    points: points.map((p) => ({
      lat: p.lat,
      lng: p.lng,
      time,
      temp: time.map(() => w.temp ?? 31),
      rainP: time.map(() => w.rainP),
      rainMm: time.map(() => (w.rainP >= 50 ? 3 : 0)),
      code: time.map(() => (w.rainP >= 50 ? 61 : 1)),
      uv: time.map(() => w.uv ?? 5),
    })),
  }
}

export const makeVisit = (placeId: string, over: Partial<Visit> = {}): Visit => ({
  id: `v-${placeId}-${over.at ?? 0}`,
  placeId,
  at: at(15),
  rating: 4,
  note: '',
  hasPhoto: false,
  place: { name: placeId, cat: 'cafe', area: 'Quận 1', region: 'hcm', dest: null, lat: 10.77, lng: 106.7 },
  km: 2,
  ...over,
})
