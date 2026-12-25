import { randomText } from './bytes'
import { connect, createReader, DISCONNECT, PING, publish, subscribe } from './packet'

/** Hai máy chủ MQTT công cộng, miễn phí, không cần tài khoản. Nối cả hai, bên nào tới trước thì nhận. */
export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt']

const KEEP_ALIVE_S = 60
const PING_EVERY = 25_000
const PONG_WITHIN = 8_000
/** Bắt tay quá lâu thì bỏ, nối lại từ đầu. */
const OPEN_WITHIN = 12_000
const RETRY = [500, 1500, 4000, 8000, 15_000]
/** EMQX nhiều khi không giữ tin đầu tiên của một kết nối, nên lát sau gửi thêm lần nữa. */
const REPEAT_AFTER = 2500
/** Tin giữ lại tự biến mất khỏi máy chủ sau 3 ngày. */
const EXPIRY_S = 3 * 24 * 3600

export interface Channel {
  /** Gửi bản mới nhất của mình. Nối lại lúc nào cũng gửi lại, nên mất tin giữa chừng không sao. */
  send: (payload: Uint8Array<ArrayBuffer>) => void
  /** Vừa mở lại máy hoặc vừa có mạng: kiểm tra đường dây ngay, khỏi chờ. */
  wake: () => void
  close: () => void
}

interface Options {
  brokers?: string[]
  /** Nhóm chủ đề của phòng, không có dấu gạch chéo ở cuối. */
  topic: string
  /** Chủ đề con của riêng mình. */
  me: string
  onMessage: (from: string, payload: Uint8Array<ArrayBuffer>) => void
  /** Số máy chủ đang nối được. */
  onLinks: (up: number) => void
}

export function openChannel({ brokers = BROKERS, topic, me, onMessage, onLinks }: Options): Channel {
  let mine: Uint8Array<ArrayBuffer> | null = null
  const up = new Set<string>()
  const setUp = (url: string, on: boolean) => {
    if (on === up.has(url)) return
    if (on) up.add(url)
    else up.delete(url)
    onLinks(up.size)
  }
  const met = new Set<string>()
  let greet: ReturnType<typeof setTimeout> | undefined
  const sendAll = () => {
    if (mine) for (const link of links) link.push(publish(`${topic}/${me}`, mine, EXPIRY_S))
  }
  const links = brokers.map((url) =>
    openLink(url, {
      topic,
      hello: () => (mine ? publish(`${topic}/${me}`, mine, EXPIRY_S) : null),
      onReady: () => setUp(url, true),
      onDown: () => setUp(url, false),
      onMessage: (full, payload) => {
        const from = full.slice(topic.length + 1)
        // Tin rỗng là máy chủ báo tin giữ lại đã bị xoá.
        if (!full.startsWith(`${topic}/`) || payload.length === 0) return
        // Có người mới: gửi lại phiếu của mình, phòng khi máy chủ không giữ. Lệch nhau chút để khỏi dồn một lúc.
        if (from !== me && !met.has(from)) {
          met.add(from)
          clearTimeout(greet)
          greet = setTimeout(sendAll, 300 + Math.random() * 700)
        }
        onMessage(from, payload)
      },
    }),
  )
  return {
    send: (payload) => {
      mine = payload
      sendAll()
    },
    wake: () => {
      for (const link of links) link.wake()
    },
    close: () => {
      clearTimeout(greet)
      for (const link of links) link.close()
    },
  }
}

interface LinkOptions {
  topic: string
  /** Tin gửi ngay khi nối xong và nhắc lại theo nhịp. */
  hello: () => Uint8Array<ArrayBuffer> | null
  onReady: () => void
  onDown: () => void
  onMessage: (topic: string, payload: Uint8Array<ArrayBuffer>) => void
}

/** Đường dây tới một máy chủ, tự nối lại khi rớt. */
function openLink(url: string, { topic, hello, onReady, onDown, onMessage }: LinkOptions) {
  let socket: WebSocket | null = null
  let ready = false
  let closed = false
  let tries = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let beat: ReturnType<typeof setInterval> | undefined
  let deadline: ReturnType<typeof setTimeout> | undefined
  let again: ReturnType<typeof setTimeout> | undefined

  const push = (packet: Uint8Array<ArrayBuffer>) => {
    if (ready && socket?.readyState === WebSocket.OPEN) socket.send(packet)
  }

  const drop = () => {
    const old = socket
    socket = null
    ready = false
    clearInterval(beat)
    clearTimeout(deadline)
    clearTimeout(again)
    if (old) {
      old.onopen = old.onmessage = old.onerror = old.onclose = null
      old.close()
    }
    onDown()
    if (closed) return
    clearTimeout(retry)
    retry = setTimeout(open, RETRY[Math.min(tries++, RETRY.length - 1)])
  }

  const expect = (ms: number) => {
    clearTimeout(deadline)
    deadline = setTimeout(drop, ms)
  }
  const greet = () => {
    const packet = hello()
    if (packet) push(packet)
  }
  const ping = () => {
    if (!ready) return
    greet()
    push(PING)
    expect(PONG_WITHIN)
  }

  function open() {
    clearTimeout(retry)
    const read = createReader()
    let ws: WebSocket
    try {
      ws = new WebSocket(url, 'mqtt')
    } catch {
      return drop()
    }
    socket = ws
    ws.binaryType = 'arraybuffer'
    expect(OPEN_WITHIN)
    ws.onopen = () => ws.send(connect(`xx-${randomText(9)}`, KEEP_ALIVE_S))
    ws.onclose = drop
    ws.onerror = drop
    ws.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!(data instanceof ArrayBuffer)) return drop()
      // Có tin tới nghĩa là đường dây còn sống.
      if (ready) clearTimeout(deadline)
      try {
        for (const p of read(new Uint8Array(data))) {
          if ((p.type === 'connack' || p.type === 'suback') && !p.ok) return drop()
          if (p.type === 'connack') ws.send(subscribe(`${topic}/+`))
          if (p.type === 'suback') {
            ready = true
            tries = 0
            clearTimeout(deadline)
            beat = setInterval(ping, PING_EVERY)
            onReady()
            greet()
            again = setTimeout(greet, REPEAT_AFTER)
          }
          if (p.type === 'publish') onMessage(p.topic, p.payload)
        }
      } catch {
        drop()
      }
    }
  }
  open()

  return {
    push,
    wake: () => {
      if (ready) ping()
      else if (!socket) {
        tries = 0
        open()
      }
    },
    close: () => {
      closed = true
      push(DISCONNECT)
      clearTimeout(retry)
      drop()
    },
  }
}
