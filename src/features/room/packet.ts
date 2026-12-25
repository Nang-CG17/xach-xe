import { fromUtf8, utf8 } from './bytes'

/**
 * Vừa đủ MQTT 5 cho phòng chơi: nối, nghe một nhóm chủ đề, gửi tin giữ lại (QoS 0), giữ nhịp.
 * Dùng bản 5 thay vì 3.1.1 để tin giữ lại có hạn, tự biến mất khỏi máy chủ công cộng.
 * Đặc tả: https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html
 */
type Bytes = Uint8Array<ArrayBuffer>

const join = (...parts: (Bytes | number[])[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Số dài thay đổi: mỗi byte 7 bit, bit cao báo còn nữa. */
function varint(n: number): number[] {
  const out: number[] = []
  let left = n
  do {
    const digit = left % 128
    left = Math.floor(left / 128)
    out.push(left > 0 ? digit | 0x80 : digit)
  } while (left > 0)
  return out
}

const u16 = (n: number): number[] => [(n >> 8) & 0xff, n & 0xff]
const u32 = (n: number): number[] => [...u16(n >>> 16), ...u16(n & 0xffff)]

function text(s: string): Bytes {
  const b = utf8(s)
  return join(u16(b.length), b)
}

const packet = (first: number, ...body: (Bytes | number[])[]): Bytes => {
  const rest = join(...body)
  return join([first], varint(rest.length), rest)
}

export const connect = (clientId: string, keepAliveS: number): Bytes =>
  packet(0x10, text('MQTT'), [5, 0x02], u16(keepAliveS), [0], text(clientId))

/** noLocal: khỏi nhận lại tin do chính mình gửi. */
export const subscribe = (filter: string): Bytes => packet(0x82, u16(1), [0], text(filter), [0x04])

export const publish = (topic: string, payload: Bytes, expiryS: number): Bytes =>
  packet(0x31, text(topic), [5, 0x02], u32(expiryS), payload)

export const PING: Bytes = new Uint8Array([0xc0, 0])
export const DISCONNECT: Bytes = new Uint8Array([0xe0, 0])

export type Incoming =
  | { type: 'connack'; ok: boolean }
  | { type: 'suback'; ok: boolean }
  | { type: 'publish'; topic: string; payload: Bytes }
  | { type: 'pong' }
  | { type: 'other' }

/** Tin lớn hơn mức này không phải của app. */
const MAX_PACKET = 64 * 1024

/** Đọc số dài thay đổi, null khi chưa đủ byte. */
function readVarint(b: Bytes, at: number): { value: number; next: number } | null {
  let value = 0
  for (let i = 0; i < 4; i++) {
    const byte = b[at + i]
    if (byte === undefined) return null
    value += (byte & 0x7f) * 128 ** i
    if (byte < 0x80) return { value, next: at + i + 1 }
  }
  throw new Error('Độ dài gói tin sai')
}

function parse(first: number, body: Bytes): Incoming {
  switch (first >> 4) {
    case 2:
      return { type: 'connack', ok: body[1] === 0 }
    case 3: {
      const topicEnd = 2 + ((body[0] ?? 0) << 8) + (body[1] ?? 0)
      const topic = fromUtf8(body.slice(2, topicEnd))
      // QoS lớn hơn 0 thì có thêm hai byte mã gói. App chỉ xin QoS 0 nhưng cứ đọc cho đúng.
      const props = readVarint(body, topicEnd + ((first & 0x06) > 0 ? 2 : 0))
      if (topic === null || !props) return { type: 'other' }
      return { type: 'publish', topic, payload: body.slice(props.next + props.value) }
    }
    case 9:
      return { type: 'suback', ok: (body.at(-1) ?? 0x80) < 0x80 }
    case 13:
      return { type: 'pong' }
    default:
      return { type: 'other' }
  }
}

/** Ghép các mảnh nhận được thành gói tin. Ném lỗi khi dữ liệu không phải MQTT, lúc đó nên ngắt rồi nối lại. */
export function createReader(): (chunk: Bytes) => Incoming[] {
  let buffer: Bytes = new Uint8Array()
  return (chunk) => {
    buffer = join(buffer, chunk)
    const out: Incoming[] = []
    for (;;) {
      const first = buffer[0]
      const length = first === undefined ? null : readVarint(buffer, 1)
      if (first === undefined || !length) return out
      if (length.value > MAX_PACKET) throw new Error('Gói tin quá lớn')
      const end = length.next + length.value
      if (buffer.length < end) return out
      out.push(parse(first, buffer.slice(length.next, end)))
      buffer = buffer.slice(end)
    }
  }
}
