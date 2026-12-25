import { describe, expect, test } from 'vitest'
import { fmtDayShort, fmtTime } from '../../lib/time'
import { initialQuick, needsPart, pickedWhen, type Quick, toAsk, whenOptions } from './quick'

// 24/12/2026 là Thứ 5.
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime()
const labels = (span: Quick['span'], now: number) => whenOptions(span, now).map((o) => o.label)
const start = (q: Quick, now: number) => {
  const s = toAsk(q, now).start
  return `${fmtDayShort(s)} ${fmtTime(s)}`
}

describe('các lựa chọn đi lúc nào', () => {
  test('trưa thứ 5 đi vài tiếng', () => {
    expect(labels('short', at(24, 12))).toEqual(['Bây giờ', 'Tối nay', 'Ngày mai', 'Thứ 7', 'Chủ nhật'])
  })
  test('đang tối thì không còn "Tối nay"', () => {
    expect(labels('half', at(24, 20))).not.toContain('Tối nay')
  })
  test('đi cả ngày: sáng sớm còn đi hôm nay được, trưa thì không', () => {
    expect(labels('day', at(24, 7))[0]).toBe('Hôm nay')
    expect(labels('day', at(24, 12))[0]).toBe('Ngày mai')
  })
})

describe('đổi lựa chọn thành yêu cầu', () => {
  const base = initialQuick(at(24, 12), null)
  test('mặc định ban ngày là đi ngay', () => {
    expect(start(base, at(24, 12))).toBe('Thứ 5, 24/12 12:15')
  })
  test('tối nay', () => {
    expect(start({ ...base, when: 'tonight' }, at(24, 12))).toBe('Thứ 5, 24/12 18:30')
  })
  test('chiều thứ 7', () => {
    const q: Quick = { ...base, when: `d:${at(26, 0)}`, part: 'afternoon' }
    expect(needsPart(q, at(24, 12))).toBe(true)
    expect(start(q, at(24, 12))).toBe('Thứ 7, 26/12 14:30')
  })
  test('đang chọn "Bây giờ" mà đổi sang cả ngày thì thành sáng mai', () => {
    const q: Quick = { ...base, span: 'day' }
    expect(pickedWhen(q, at(24, 12))).toBe(`d:${at(25, 0)}`)
    expect(needsPart(q, at(24, 12))).toBe(false)
    expect(start(q, at(24, 12))).toBe('Thứ 6, 25/12 06:30')
  })
  test('mở app lúc khuya thì mặc định là sáng gần nhất', () => {
    expect(start(initialQuick(at(24, 23, 30), null), at(24, 23, 30))).toBe('Thứ 6, 25/12 08:00')
    expect(start(initialQuick(at(25, 2), null), at(25, 2))).toBe('Thứ 6, 25/12 08:00')
  })
  test('nhớ thời lượng và đi với ai của lần trước', () => {
    expect(initialQuick(at(24, 12), { span: 'short', who: 'gia-dinh' })).toMatchObject({
      span: 'short',
      who: 'gia-dinh',
    })
  })
})
