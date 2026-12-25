import { describe, expect, test } from 'vitest'
import { at } from '../../engine/testkit'
import { randomText } from './bytes'
import {
  type Ballot,
  decodeRoom,
  decodeVote,
  encodeRoom,
  encodeVote,
  MAX_MEMBERS,
  mergeBallot,
  newKey,
  newMemberId,
  newRoomId,
  outcome,
  type RoomInfo,
  readBallots,
  swipe,
  unswipe,
  writeBallots,
} from './protocol'
import { seal, unseal } from './seal'

const deck = ['p:cho-noi-cai-rang', 'd:vung-tau', 'p:c']
const info: RoomInfo = {
  id: newRoomId(),
  key: newKey(),
  host: newMemberId(),
  hostName: 'Bé Ớt 🌶️',
  ask: { span: 'half', start: at(14.5), who: 'ban' },
  deck,
}
const ballot = (over: Partial<Ballot> = {}): Ballot => ({
  id: newMemberId(),
  name: 'Lan',
  seq: 1,
  seen: 3,
  likes: [],
  open: false,
  final: null,
  ...over,
})

describe('link phòng', () => {
  test('gửi đi rồi mở ra y nguyên, chỉ có ký tự an toàn', () => {
    for (let i = 0; i < 200; i++) {
      const room = { ...info, id: newRoomId(), key: newKey(), host: newMemberId() }
      const code = encodeRoom(room)
      expect(code).toMatch(/^1_[A-Za-z0-9_.-]+[a-z0-9]$/)
      expect(decodeRoom(code)).toEqual({ ok: true, value: room })
    }
  })
  test('bị cắt ở bất kỳ chỗ nào cũng nhận ra', () => {
    const code = encodeRoom(info)
    for (let n = 0; n < code.length; n++) expect(decodeRoom(code.slice(0, n)).ok).toBe(false)
  })
  test('link của bản app mới hơn thì báo cập nhật', () => {
    expect(decodeRoom(encodeRoom(info).replace(/^1/, '2'))).toEqual({ ok: false, why: 'newer' })
  })
  test('thẻ lạ, bộ bài trống hay quá dài đều bị từ chối', () => {
    for (const bad of [[], ['x:a'], ['p:<b>'], Array(21).fill('p:a')]) {
      expect(decodeRoom(encodeRoom({ ...info, deck: bad })).ok).toBe(false)
    }
  })
})

describe('phiếu', () => {
  test('quẹt xong mới gửi đã thích gì', () => {
    let b = ballot({ seen: 0 })
    b = swipe(b, deck, true)
    b = swipe(b, deck, false)
    expect(writeBallots([b], deck)).not.toContain('[0]')
    expect(readBallots(writeBallots([b], deck), deck)).toMatchObject([{ seen: 2, likes: [] }])
    b = swipe(b, deck, true)
    expect(readBallots(writeBallots([b, ballot({ id: b.id })], deck), deck)[0]).toEqual(b)
    expect(swipe(b, deck, true)).toBe(b)
  })
  test('lùi một thẻ thì bỏ luôn lượt thích của thẻ đó', () => {
    const b = swipe(swipe(ballot({ seen: 0 }), deck, true), deck, true)
    expect(unswipe(b, deck)).toMatchObject({ seen: 1, likes: [deck[0]] })
    expect(unswipe(ballot({ seen: 0 }), deck).seen).toBe(0)
  })
  test('phiếu rác bị bỏ, không làm hỏng phòng', () => {
    const id = newMemberId()
    const bad: unknown[] = [
      null,
      {},
      [],
      ['x', 'A', 1, 1, null, 0, null],
      [id, 5, 1, 1, null, 0, null],
      [id, 'A', -1, 1, null, 0, null],
      [id, 'A', 1, 99, null, 0, null],
      [id, 'A', 1, 3, 'tất cả', 0, null],
      [id, 'A', 1, 3, [0], 0, 'kèo lạ'],
    ]
    const good = ballot({ likes: ['p:c'] })
    const [ok] = JSON.parse(writeBallots([good], deck))
    expect(readBallots(JSON.stringify([...bad, ok]), deck)).toEqual([good])
    for (const x of ['không phải json', '{}', '7', null]) expect(readBallots(x, deck)).toEqual([])
  })
  test('nói đã xong mà không kèm lượt thích thì chưa tính là xong; tên dài bị cắt; thẻ ngoài bộ bài bị bỏ', () => {
    const id = newMemberId()
    expect(readBallots(JSON.stringify([[id, 'A', 1, 3, null, 0, null]]), deck)[0]?.seen).toBe(2)
    expect(readBallots(JSON.stringify([[id, `  ${'dài '.repeat(20)}`, 1, 3, [0, 0, 9], 0, null]]), deck)).toMatchObject(
      [{ name: 'dài dài dài dài dài ', likes: [deck[0]] }],
    )
  })
})

describe('gộp phiếu', () => {
  test('tới trễ, tới hai lần, lộn thứ tự đều ra một kết quả', () => {
    const a = [ballot({ id: 'a', seq: 1 }), ballot({ id: 'a', seq: 2 }), ballot({ id: 'a', seq: 3, name: 'Mới' })]
    const orders = [
      [0, 1, 2],
      [2, 1, 0],
      [1, 2, 0, 2, 1],
      [2, 0, 1, 0],
    ]
    for (const order of orders) {
      const got = order.flatMap((i) => a[i] ?? []).reduce(mergeBallot, [])
      expect(got).toEqual([a[2]])
    }
  })
  test('phòng có giới hạn số người', () => {
    const many = Array.from({ length: 50 }, (_, i) => ballot({ id: `${i}` }))
    expect(many.reduce(mergeBallot, [])).toHaveLength(MAX_MEMBERS)
  })
})

describe('kết quả', () => {
  test('chỗ cả nhóm thích đứng riêng, còn lại xếp theo số phiếu, chưa quẹt xong thì chưa tính', () => {
    const got = outcome(
      [
        ballot({ likes: ['p:c', 'd:vung-tau'] }),
        ballot({ likes: ['p:c', 'p:cho-noi-cai-rang'] }),
        ballot({ likes: ['p:c', 'd:vung-tau'] }),
        ballot({ seen: 1, likes: ['p:cho-noi-cai-rang'] }),
      ],
      deck,
    )
    expect(got).toEqual({
      voters: 3,
      all: [{ key: 'p:c', likes: 3 }],
      rest: [
        { key: 'd:vung-tau', likes: 2 },
        { key: 'p:cho-noi-cai-rang', likes: 1 },
      ],
    })
  })
  test('không ai thích gì thì cả hai danh sách trống', () => {
    expect(outcome([ballot(), ballot()], deck)).toEqual({ voters: 2, all: [], rest: [] })
    expect(outcome([], deck)).toEqual({ voters: 0, all: [], rest: [] })
  })
})

describe('mã hoá và link phiếu', () => {
  test('đúng khoá thì mở được, link phiếu đi về nguyên vẹn', async () => {
    const b = ballot({ likes: ['p:c'] })
    const code = encodeVote(info.id, await seal(writeBallots([b], deck), info.key, info.id))
    expect(code).toMatch(/^[A-Za-z0-9_.-]+[a-z0-9]$/)
    const got = decodeVote(code)
    if (!got.ok) throw new Error('phải đọc được')
    expect(got.value.roomId).toBe(info.id)
    expect(readBallots(await unseal(got.value.sealed, info.key, info.id), deck)).toEqual([b])
    expect(decodeVote(code.slice(0, -5)).ok).toBe(false)
  })
  test('sai khoá, sai phòng, bị sửa hay là rác thì ra null', async () => {
    const sealed = await seal('bí mật', info.key, info.id)
    expect(new TextDecoder().decode(sealed)).not.toContain('bí mật')
    expect(await unseal(sealed, newKey(), info.id)).toBeNull()
    expect(await unseal(sealed, info.key, newRoomId())).toBeNull()
    const broken = sealed.slice()
    broken[20] = (broken[20] ?? 0) ^ 1
    expect(await unseal(broken, info.key, info.id)).toBeNull()
    expect(await unseal(new Uint8Array(3), info.key, info.id)).toBeNull()
    expect(await unseal(sealed, randomText(3), info.id)).toBeNull()
  })
})
