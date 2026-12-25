import { expect, test } from 'vitest'
import { loadCatalog } from '../../../scripts/data/load.ts'
import { buildAround } from '../../engine'
import { parseDay } from '../../engine/context'
import { at, makeCtx } from '../../engine/testkit'
import { DAY } from '../../lib/time'
import type { Ask } from '../../types'
import { eventDays, firstFit, fits, openDays, spansFor } from './around'
import { asPlace } from './filter'

const c = loadCatalog()
const now = at(14)
const ctx = makeCtx({ places: c.places, dests: c.destinations, events: c.events, now })

test('chỗ nào trong kho cũng có ít nhất một giờ đi được, trừ nơi quá xa để đi hai ngày', () => {
  const stuck: string[] = []
  for (const spot of [...c.places, ...c.events]) {
    const place = asPlace(spot)
    if (place.closed || ('start' in spot && parseDay(spot.end) + DAY <= now)) continue
    const days = 'start' in spot ? eventDays(parseDay(spot.start), parseDay(spot.end), now) : openDays(place, now)
    const build = (ask: Ask) => buildAround(`p:${place.id}`, ask, ctx)
    const ask = firstFit({ place, spans: spansFor(place), days, now }, 'doi', undefined, build)
    if (!ask) stuck.push(`${place.id} (${place.dest ?? place.area})`)
    else {
      const keo = build(ask)
      expect(keo && fits(keo, place), place.id).toBe(true)
      if (days && keo) {
        const stop = keo.stops.find((s) => s.placeId === place.id)
        expect(stop?.arrive, place.id).toBeGreaterThanOrEqual(parseDay('start' in spot ? spot.start : ''))
      }
    }
  }
  expect(stuck).toEqual([])
})

test('ngày của sự kiện: ngắn thì đủ ngày, dài thì chọn ngày đầu, cuối tuần, ngày cuối', () => {
  const day = (d: number, m: number, y: number) => at(0, d, m, y)
  expect(eventDays(day(28, 12, 2026), day(31, 12, 2026), now).map((d) => d.sub)).toEqual([
    '28/12',
    '29/12',
    '30/12',
    '31/12',
  ])
  expect(eventDays(day(20, 12, 2026), day(27, 12, 2026), now).map((d) => d.label)).toEqual(['Hôm nay', 'Ngày mai'])
  const long = eventDays(day(21, 1, 2027), day(10, 2, 2027), now)
  expect(long[0]?.sub).toBe('21/1')
  expect(long.length).toBeLessThanOrEqual(6)
})
