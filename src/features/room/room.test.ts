import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { at, HOME, makeAsk, makeCtx, makePlace } from '../../engine/testkit'
import { decodeKeo, encodeKeo } from '../../lib/share'
import type { DataFile, Destination, Place, PlaceEvent } from '../../types'
import { type Ballot, decodeRoom, encodeRoom, outcome, readBallots, writeBallots } from './protocol'
import {
  createRoom,
  drawDeck,
  finalCode,
  hasVoted,
  isHost,
  isOld,
  isOpen,
  joinRoom,
  keoFor,
  labels,
  myBallot,
  nextPerson,
  type Room,
  receive,
  setFinal,
  setOpen,
  setPassing,
  undoVote,
  vote,
} from './room'

const load = <T>(name: string): T[] =>
  (JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8')) as DataFile<T>).items

const now = at(8)
const ctx = makeCtx({
  places: load<Place>('places'),
  dests: load<Destination>('destinations'),
  events: load<PlaceEvent>('events'),
  now,
})
const ask = makeAsk({ span: 'half', start: at(9), who: 'ban' })
const deck = ['p:a', 'p:b', 'p:c']

const open = () => createRoom('Ớt', ask, deck, false, now)
const enter = (host: Room, name: string) => {
  const got = decodeRoom(encodeRoom(host.info))
  if (!got.ok) throw new Error('link hỏng')
  return joinRoom(got.value, name, now)
}
const swipeAll = (r: Room, likes: string) => [...likes].reduce((x, c) => vote(x, c === '1'), r)
/** Như gửi qua mạng: đóng gói rồi mở ra lại. */
const send = (from: Room, to: Room) => receive(to, readBallots(writeBallots(from.ballots, deck), deck))
const mine = (r: Room): Ballot => {
  const b = myBallot(r)
  if (!b) throw new Error('mất phiếu của mình')
  return b
}

/** Mã kèo thật: phiếu mang mã giả thì bên nhận bỏ luôn. */
const realCode = () => {
  const key = drawDeck(ask, ctx)?.[0]
  const keo = key && keoFor(key, ask, ctx)
  const code = keo && encodeKeo(keo)
  if (!code) throw new Error('không ghép được kèo')
  return code
}

describe('bộ bài', () => {
  test('10 thẻ khác nhau, thẻ nào cũng ghép và gửi được lịch trình', () => {
    for (const span of ['short', 'half', 'day'] as const) {
      const a = { ...ask, span }
      const got = drawDeck(a, ctx)
      expect(got).toHaveLength(10)
      expect(new Set(got).size).toBe(10)
      for (const key of got ?? []) {
        const keo = keoFor(key, a, ctx)
        const code = keo && encodeKeo(keo)
        expect(code && decodeKeo(code), key).toBeTruthy()
      }
    }
  })

  test('không đưa chỗ tự thêm vào phòng', () => {
    const custom = Array.from({ length: 5 }, (_, i) => makePlace(`rieng-${i}`, { custom: true, ...HOME }))
    const places = Array.from({ length: 5 }, (_, i) => makePlace(`chung-${i}`))
    const got = drawDeck(makeAsk(), makeCtx({ places: [...custom, ...places] }))
    expect(got?.length).toBeGreaterThanOrEqual(3)
    expect(got?.filter((k) => k.includes('rieng'))).toEqual([])
  })

  test('quá ít chỗ thì báo null', () => {
    expect(drawDeck(makeAsk(), makeCtx({ places: [makePlace('a')] }))).toBeNull()
  })
})

describe('chơi một ván', () => {
  test('hai máy ra cùng kết quả và cùng kèo đã chốt', () => {
    let host = open()
    let guest = enter(host, 'Lan')
    expect([isHost(host), isHost(guest)]).toEqual([true, false])
    host = swipeAll(send(guest, host), '110')
    guest = swipeAll(send(host, guest), '010')
    host = setOpen(send(guest, host))
    guest = send(host, guest)
    expect(isOpen(guest)).toBe(true)
    expect(outcome(guest.ballots, deck)).toEqual(outcome(host.ballots, deck))
    expect(outcome(host.ballots, deck).all.map((s) => s.key)).toEqual(['p:b'])
    const code = realCode()
    guest = send(setFinal(host, code), guest)
    expect(finalCode(guest)).toBe(code)
  })

  test('chủ phòng đổi ý thì khách cũng thấy', () => {
    const code = realCode()
    const host = setFinal(open(), code)
    const guest = send(host, enter(host, 'Lan'))
    expect(finalCode(guest)).toBe(code)
    expect(finalCode(send(setFinal(host, null), guest))).toBeNull()
  })

  test('mã kèo giả thì không nhận', () => {
    const host = open()
    expect(finalCode(send(setFinal(host, 'ma-gia'), enter(host, 'Lan')))).toBeNull()
  })

  test('khách vào muộn nhận đủ phiếu qua bất kỳ ai trong phòng', () => {
    const host = swipeAll(open(), '111')
    const lan = send(host, enter(host, 'Lan'))
    const ti = send(lan, enter(host, 'Tí'))
    expect(ti.ballots.map((b) => b.name).sort()).toEqual(['Lan', 'Tí', 'Ớt'])
  })

  test('bản cũ của mình từ máy khác không đè phiếu đang quẹt', () => {
    const start = open()
    const old = send(start, enter(start, 'Lan'))
    const host = send(old, swipeAll(start, '11'))
    expect(mine(host)).toMatchObject({ seen: 2, likes: ['p:a', 'p:b'] })
  })

  test('không có gì mới thì giữ nguyên phòng, khỏi gửi vòng vòng', () => {
    const host = open()
    const guest = send(host, enter(host, 'Lan'))
    expect(send(host, guest)).toBe(guest)
  })
})

test('lùi từng thẻ để sửa, kể cả khi đã quẹt xong', () => {
  let r = swipeAll(open(), '11')
  r = undoVote(r)
  expect(mine(r)).toMatchObject({ seen: 1, likes: ['p:a'] })
  r = swipeAll(r, '01')
  expect(hasVoted(r, mine(r))).toBe(true)
  expect(mine(r).likes).toEqual(['p:a', 'p:c'])
  r = undoVote(r)
  expect(hasVoted(r, mine(r))).toBe(false)
  expect(mine(r)).toMatchObject({ seen: 2, likes: ['p:a'] })
})

test('chuyền máy: người sau không đụng phiếu người trước, vẫn chốt được', () => {
  let r = createRoom('Ba', ask, deck, true, now)
  r = swipeAll(r, '100')
  r = swipeAll(nextPerson(r, 'Mẹ'), '101')
  expect(r.ballots.map((b) => [b.name, b.likes])).toEqual([
    ['Ba', ['p:a']],
    ['Mẹ', ['p:a', 'p:c']],
  ])
  r = setFinal(setOpen(r), 'ma')
  expect([isOpen(r), finalCode(r)]).toEqual([true, 'ma'])
})

test('phòng qua mạng chuyền máy giữa chừng rồi trả máy về chủ phòng', () => {
  const host = swipeAll(open(), '100')
  let r = swipeAll(nextPerson(setPassing(host, true), 'Mẹ'), '110')
  r = setPassing(r, false)
  expect(r.me).toBe(host.me)
  expect(mine(r).likes).toEqual(['p:a'])
  // Người ở xa vẫn nhận được phiếu của người vừa mượn máy.
  const lan = send(r, enter(host, 'Lan'))
  expect(lan.ballots.map((b) => b.name).sort()).toEqual(['Lan', 'Mẹ', 'Ớt'])
})

test('trùng tên thì thêm số, máy nào cũng ra cùng một số', () => {
  const host = open()
  const lan = enter(host, 'Lan')
  const r = send(enter(host, 'lan'), send(lan, host))
  const names = labels(r)
  expect([...names.values()].map((n) => n.toLowerCase()).sort()).toEqual(['lan', 'lan (2)', 'ớt'])
  expect(labels({ ...r, ballots: [...r.ballots].reverse() })).toEqual(names)
})

test('phòng dọn sau giờ đi hai ngày', () => {
  const r = open()
  expect(isOld(r, at(9, 28))).toBe(false)
  expect(isOld(r, at(9.5, 28))).toBe(true)
})
