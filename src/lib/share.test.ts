import { describe, expect, test } from 'vitest'
import { at } from '../engine/testkit'
import { hashString } from './geo'
import { decodeKeo, encodeKeo, type SharedKeo } from './share'

const keo: SharedKeo = {
  id: 'o:dong-thap',
  kind: 'overnight',
  start: at(6),
  end: at(16.5, 27),
  stops: [
    { placeId: 'gao-giong', arrive: at(10.75), stay: 2.5, day: 1 },
    { placeId: 'xeo-quyt', arrive: at(8, 27), stay: 1.25, day: 2 },
  ],
}

test('gửi đi rồi mở ra vẫn y nguyên', () => {
  const code = encodeKeo(keo)
  expect(code).toMatch(/^1_[0-9a-z]{3}_o_dong-thap_[0-9a-z]+_[0-9a-z]+_gao-giong\./)
  expect(decodeKeo(code ?? '')).toEqual(keo)
  const city: SharedKeo = { ...keo, id: 'c:a', kind: 'city', stops: [{ placeId: 'a', arrive: at(7), stay: 0.75 }] }
  expect(decodeKeo(encodeKeo(city) ?? '')).toEqual(city)
})

test('link ngắn và chỉ có ký tự an toàn cho mọi ứng dụng nhắn tin', () => {
  const code = encodeKeo(keo) ?? ''
  expect(code).toMatch(/^[a-z0-9_.-]+$/)
  expect(code.length).toBeLessThan(120)
})

describe('link hỏng thì trả về null', () => {
  const good = encodeKeo(keo) ?? ''
  test('cắt ở bất kỳ chỗ nào cũng nhận ra', () => {
    for (let n = 0; n < good.length; n++) expect(decodeKeo(good.slice(0, n))).toBeNull()
  })
  test('bản mới hơn', () => {
    expect(decodeKeo(good.replace(/^1/, '2'))).toBeNull()
  })

  /** Đúng mã kiểm tra nhưng nội dung sai: người ta tự chế link. */
  const forge = (body: string) => decodeKeo(`1_${(hashString(body) % 36 ** 3).toString(36).padStart(3, '0')}_${body}`)
  test.each([
    ['không có chặng nào', 'c_a_hr1_a0'],
    ['chặng thiếu giờ', 'c_a_hr1_a0_a'],
    ['ngày lạ', 'o_a_hr1_a0_a.1.1.9'],
    ['mã có ký tự lạ', 'c_<script>_hr1_a0_a.1.1'],
    ['loại lạ', 'z_a_hr1_a0_a.1.1'],
    ['dài quá 5 ngày', 'c_a_hr1_zzzzz_a.1.1'],
    ['quá nhiều chặng', `c_a_hr1_a0${'_a.1.1'.repeat(20)}`],
  ])('%s', (_, body) => {
    expect(forge(body)).toBeNull()
  })
  test('link tự chế mà hợp lệ thì mở được', () => {
    expect(forge('c_a_hr1_a0_a.1.1')?.stops).toHaveLength(1)
  })
})
