import { expect, test } from 'vitest'
import { makePlace } from '../../engine/testkit'
import type { NewsItem, PlaceEvent } from '../../types'
import { currentNews } from './news'

const item = (id: string): NewsItem => ({ id, kind: 'event', text: 'Có nhạc' })
const event = (id: string, start: string, end: string) =>
  ({ ...makePlace(id), start, end, placeId: null, sure: true }) as PlaceEvent

test('sự kiện qua rồi thì tin không hiện nữa, còn trong ngày cuối thì vẫn hiện', () => {
  const spots = new Map([event('hoi', '2026-12-26', '2026-12-26'), makePlace('quan')].map((s) => [s.id, s]))
  const left = (at: string) =>
    currentNews([item('hoi'), item('quan'), item('la')], spots, Date.parse(at)).map((n) => n.id)
  expect(left('2026-12-26T23:00+07:00')).toEqual(['hoi', 'quan', 'la'])
  expect(left('2026-12-27T00:00+07:00')).toEqual(['quan', 'la'])
})
