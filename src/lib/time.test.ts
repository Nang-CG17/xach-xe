import { describe, expect, test } from 'vitest'
import {
  atHour,
  DAY,
  dayOptions,
  fmtCost,
  fmtDay,
  fmtDuration,
  fmtHoursNote,
  fmtKeoCost,
  fmtKm,
  fmtTime,
  resolveStart,
  slotOf,
  startOfDay,
  weekKey,
} from './time'

const at = (h: number, m = 0) => new Date(2026, 11, 26, h, m).getTime()

test('test chạy theo giờ Việt Nam ở mọi máy', () => {
  expect(new Date(at(8)).toISOString()).toBe('2026-12-26T01:00:00.000Z')
})

describe('slotOf', () => {
  test.each([
    [4, 59, 'khuya'],
    [5, 0, 'sang-som'],
    [8, 0, 'sang'],
    [11, 0, 'trua'],
    [14, 0, 'chieu'],
    [17, 0, 'hoang-hon'],
    [18, 30, 'toi'],
    [22, 0, 'khuya'],
  ] as const)('%i:%i là %s', (h, m, slot) => {
    expect(slotOf(at(h, m))).toBe(slot)
  })
})

describe('chữ hiển thị theo docs/DESIGN.md', () => {
  test('khoảng thời gian', () => {
    expect([0.75, 2, 2.25].map(fmtDuration)).toEqual(['45 phút', '2 tiếng', '2 tiếng 15 phút'])
  })
  test('quãng đường', () => {
    expect([0.8, 3.02, 4.25, 95.4].map(fmtKm)).toEqual(['800\u00a0m', '3\u00a0km', '4,3\u00a0km', '95\u00a0km'])
  })
  test('tiền: miễn phí khác với chưa rõ giá', () => {
    expect(fmtCost(null)).toBe('Chưa rõ giá')
    expect(fmtCost([0, 0])).toBe('Miễn phí')
    expect(fmtCost([50, 50])).toBe('50k')
    expect(fmtCost([30, 50])).toBe('30 đến 50k')
    expect(fmtCost([0, 50])).toBe('Tới 50k')
    expect(fmtCost([400, 1200])).toBe('400k đến 1,2 triệu')
    expect(fmtCost([1000, 1500])).toBe('1 đến 1,5 triệu')
    expect(fmtKeoCost({ cost: [30, 50], unpriced: 0 })).toBe('30 đến 50k')
    expect(fmtKeoCost({ cost: [30, 50], unpriced: 2 })).toBe('30 đến 50k, còn 2 chỗ chưa rõ giá')
    expect(fmtKeoCost({ cost: null, unpriced: 1 })).toBe('Chưa rõ giá')
  })
  test('ngày', () => {
    const now = at(9)
    expect(fmtDay(at(20), now)).toBe('Hôm nay')
    expect(fmtDay(at(1) + DAY, now)).toBe('Ngày mai')
    expect(fmtDay(at(9) + 7 * DAY, now)).toBe('Thứ 7, 2/1')
  })
})

describe('dayOptions', () => {
  test('thứ 7: hôm nay, ngày mai và cuối tuần sau, không trùng', () => {
    const days = dayOptions(at(9))
    expect(days.map((d) => d.label)).toEqual(['Hôm nay', 'Ngày mai', 'Thứ 7'])
  })
  test('thứ 4: có cả hai ngày cuối tuần', () => {
    const days = dayOptions(new Date(2026, 11, 23, 9).getTime())
    expect(days.map((d) => d.label)).toEqual(['Hôm nay', 'Ngày mai', 'Thứ 7', 'Chủ nhật'])
  })
})

describe('resolveStart', () => {
  const today = startOfDay(at(0))
  test('đi ngay thì chừa 15 phút chuẩn bị, làm tròn lên 15 phút', () => {
    expect(fmtTime(resolveStart(today, 'now', 'short', at(14, 3)))).toBe('14:30')
  })
  test('buổi đã qua trong hôm nay thì đi ngay', () => {
    expect(fmtTime(resolveStart(today, 'morning', 'short', at(15)))).toBe('15:15')
  })
  test('đi cả ngày mà đã quá 9 giờ thì dời sang sáng mai', () => {
    expect(resolveStart(today, 'now', 'day', at(10))).toBe(atHour(today + DAY, 6.5))
    expect(resolveStart(today + DAY, 'morning', 'overnight', at(10))).toBe(atHour(today + DAY, 6))
  })
})

test('weekKey: qua năm mới vẫn đúng tuần', () => {
  expect(weekKey(new Date(2026, 11, 31).getTime())).toBe('2026-W53')
  expect(weekKey(new Date(2027, 0, 3).getTime())).toBe('2026-W53')
  expect(weekKey(new Date(2027, 0, 4).getTime())).toBe('2027-W01')
})

test('giờ ghi bằng lời viết theo giọng của app', () => {
  expect(fmtHoursNote('T2-T6 08:00-17:00, T7 8:00 - 11:30')).toBe('T2-T6 08:00 đến 17:00, T7 8:00 đến 11:30')
})
