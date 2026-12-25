import { expect, test } from 'vitest'
import { utf8 } from './bytes'
import { connect, createReader, publish, subscribe } from './packet'

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(' ')

test('gói gửi đi đúng từng byte theo đặc tả MQTT 5', () => {
  expect(hex(connect('ab', 60))).toBe('10 0f 00 04 4d 51 54 54 05 02 00 3c 00 00 02 61 62')
  expect(hex(subscribe('a/+'))).toBe('82 09 00 01 00 00 03 61 2f 2b 04')
  expect(hex(publish('t', utf8('hi'), 259_200))).toBe('31 0b 00 01 74 05 02 00 03 f4 80 68 69')
})

test('đọc được khi các mảnh bị cắt vụn hoặc dính liền', () => {
  const connack = new Uint8Array([0x20, 3, 0, 0, 0])
  const suback = new Uint8Array([0x90, 4, 0, 1, 0, 0])
  const big = publish('phong/a', utf8('x'.repeat(300)), 60)
  const all = new Uint8Array([...connack, ...suback, ...big, 0xd0, 0])
  const want = [
    { type: 'connack', ok: true },
    { type: 'suback', ok: true },
    { type: 'publish', topic: 'phong/a', payload: utf8('x'.repeat(300)) },
    { type: 'pong' },
  ]
  expect(createReader()(all)).toEqual(want)
  const read = createReader()
  expect([...all].flatMap((b) => read(new Uint8Array([b])))).toEqual(want)
})

test('bị từ chối thì biết, dữ liệu lạ thì ném lỗi để nối lại', () => {
  expect(createReader()(new Uint8Array([0x20, 3, 0, 0x87, 0]))).toEqual([{ type: 'connack', ok: false }])
  expect(createReader()(new Uint8Array([0x90, 4, 0, 1, 0, 0x87]))).toEqual([{ type: 'suback', ok: false }])
  expect(() => createReader()(new Uint8Array([0x30, 0xff, 0xff, 0xff, 0xff]))).toThrow()
  expect(() => createReader()(new Uint8Array([0x30, 0xff, 0xff, 0xff, 0x7f]))).toThrow()
})
