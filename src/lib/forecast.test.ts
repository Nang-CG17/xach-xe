import { expect, test, vi } from 'vitest'
import { at, HOME, makeWeather } from '../engine/testkit'
import { type ForecastDeps, forecastUrl, loadWeather, parseForecast } from './forecast'
import { HOUR } from './time'
import { dedupePoints } from './weather'

const now = at(9)
const T = now / 1000
const hourly = {
  time: [T, T + 3600],
  temperature_2m: [30, 31],
  precipitation_probability: [20, null],
  precipitation: [0, 1],
  weather_code: [1, 61],
  uv_index: [null, 9],
}
const points = dedupePoints([HOME])
const deps = (over: Partial<ForecastDeps> = {}): ForecastDeps => ({
  now,
  fetch: async () => new Response(JSON.stringify({ hourly })),
  read: () => null,
  write: () => {},
  ...over,
})
const saved = (age: number) => () => JSON.stringify(makeWeather(points, now - age, { rainP: 33 }))
const offline = async () => {
  throw new TypeError('Failed to fetch')
}

test('giờ thiếu xác suất mưa bị bỏ, không coi là khô ráo', () => {
  const [s] = parseForecast({ hourly }, points)
  expect(s?.time).toEqual([now])
  expect(s?.uv).toEqual([0])
})

test('gọi mạng rồi lưu lại', async () => {
  const write = vi.fn()
  const data = await loadWeather([HOME], deps({ write }))
  expect(data?.points).toHaveLength(1)
  expect(write).toHaveBeenCalledOnce()
})

test('địa chỉ gọi đi không chứa toạ độ nhà chính xác', () => {
  expect(forecastUrl(points)).toContain('latitude=10.8&longitude=106.7&')
})

test('bản lưu dưới 1 tiếng thì không gọi mạng', async () => {
  const get = vi.fn(offline)
  expect((await loadWeather([HOME], deps({ read: saved(HOUR / 2), fetch: get })))?.points[0]?.rainP[0]).toBe(33)
  expect(get).not.toHaveBeenCalled()
})

test('mất mạng: bản lưu dưới 12 tiếng dùng được, cũ hơn hoặc hỏng thì null', async () => {
  expect(await loadWeather([HOME], deps({ read: saved(5 * HOUR), fetch: offline }))).not.toBeNull()
  expect(await loadWeather([HOME], deps({ read: saved(13 * HOUR), fetch: offline }))).toBeNull()
  expect(await loadWeather([HOME], deps({ read: () => '{hỏng', fetch: offline }))).toBeNull()
  expect(await loadWeather([HOME], deps({ fetch: async () => new Response('', { status: 429 }) }))).toBeNull()
})

test('máy không cho lưu thì vẫn có dự báo', async () => {
  const write = () => {
    throw new Error('QuotaExceeded')
  }
  expect(await loadWeather([HOME], deps({ write }))).not.toBeNull()
})
