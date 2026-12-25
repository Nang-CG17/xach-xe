import { useEffect, useRef, useState } from 'react'
import { useOnline } from '../../lib/useOnline'
import { type Channel, openChannel } from './channel'
import { ROOM_VERSION, readBallots, writeBallots } from './protocol'
import { type Room, receive } from './room'
import { useRooms } from './rooms'
import { seal, unseal } from './seal'

/** connecting: đang thử, chưa tới mức phải lo. down: quá 8 giây chưa nối được máy chủ nào. off: phòng không dùng mạng. */
export type LinkState = 'off' | 'connecting' | 'up' | 'down'

const PATIENCE = 8000

export interface RoomLink {
  state: LinkState
  retry: () => void
}

/** Giữ phòng đồng bộ với các máy khác chừng nào trang còn mở. */
export function useRoomLink(room: Room): RoomLink {
  const edit = useRooms((s) => s.edit)
  const online = useOnline()
  const channel = useRef<Channel | null>(null)
  const [up, setUp] = useState(false)
  const [late, setLate] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const { info, me, local, ballots } = room
  const { id, key } = info

  // biome-ignore lint/correctness/useExhaustiveDependencies: phần cố định của phòng không đổi, chỉ nối lại khi sang phòng khác
  useEffect(() => {
    if (local) return
    const line = openChannel({
      topic: `xachxe/${ROOM_VERSION}/${id}`,
      me,
      onLinks: (n) => setUp(n > 0),
      onMessage: (_, payload) => {
        void unseal(payload, key, id).then((text) => {
          const got = readBallots(text, info.deck)
          if (got.length > 0) edit(id, (r) => receive(r, got))
        })
      },
    })
    channel.current = line
    const wake = () => {
      if (document.visibilityState === 'visible') line.wake()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    return () => {
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      line.close()
      channel.current = null
      setUp(false)
    }
  }, [id, key, me, local, edit])

  useEffect(() => {
    if (local) return
    let alive = true
    void seal(writeBallots(ballots, info.deck), key, id).then((sealed) => {
      if (alive) channel.current?.send(sealed)
    })
    return () => {
      alive = false
    }
  }, [ballots, info.deck, key, id, local])

  // biome-ignore lint/correctness/useExhaustiveDependencies: bấm thử lại thì đếm giờ từ đầu
  useEffect(() => {
    if (up || local) return
    const timer = setTimeout(() => setLate(true), PATIENCE)
    return () => {
      clearTimeout(timer)
      setLate(false)
    }
  }, [up, local, attempt])

  const retry = () => {
    setAttempt((n) => n + 1)
    channel.current?.wake()
  }
  // Máy đang mất mạng thì biết chắc rồi, khỏi chờ đủ 8 giây mới nói.
  return { state: local ? 'off' : !online ? 'down' : up ? 'up' : late ? 'down' : 'connecting', retry }
}
