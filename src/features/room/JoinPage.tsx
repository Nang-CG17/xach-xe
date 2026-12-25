import { type FormEvent, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { getNow, useNow } from '../../lib/clock'
import { fmtDay, fmtTime } from '../../lib/time'
import { Button } from '../../ui/Button'
import { revealOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { TextField } from '../../ui/TextField'
import { SPANS } from '../keo/QuickForm'
import { cleanName, decodeRoom, MAX_NAME, type RoomInfo } from './protocol'
import { joinRoom } from './room'
import { useRooms } from './rooms'
import { useRoomsReady } from './useRoomsReady'

/** Mở link phòng người khác gửi. */
export default function JoinPage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()
  const ready = useRoomsReady()
  const rooms = useRooms((s) => s.rooms)
  if (!ready) return <PageSkeleton />
  const got = decodeRoom(code)
  if (!got.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không vào được phòng này</h1>
        <p>
          {got.why === 'newer'
            ? 'Link này của bản app mới hơn. Tải lại trang lúc có mạng rồi mở link lần nữa nha.'
            : 'Link bị thiếu một khúc. Nhờ người mời gửi lại, nhớ chép hết link nha.'}
        </p>
        <Button onClick={() => navigate('/choi-chung/mo')}>Mở phòng khác</Button>
      </div>
    )
  }
  const info = got.value
  if (rooms.some((r) => r.info.id === info.id)) return <Navigate to={`/phong/${info.id}`} replace />
  if (info.ask.start < now) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Phòng này qua giờ đi rồi</h1>
        <p className="tabular-nums">
          Cả nhóm hẹn {fmtDay(info.ask.start, now).toLowerCase()} lúc {fmtTime(info.ask.start)}. Rủ lại kèo mới nha.
        </p>
        <Button onClick={() => navigate('/choi-chung/mo')}>Mở phòng mới</Button>
      </div>
    )
  }
  return <JoinForm info={info} now={now} />
}

function JoinForm({ info, now }: { info: RoomInfo; now: number }) {
  const navigate = useNavigate()
  const lastName = useRooms((s) => s.name)
  const put = useRooms((s) => s.put)
  const [name, setName] = useState(lastName)
  const [tried, setTried] = useState(false)
  const { ask, hostName, deck } = info
  const span = SPANS.find((s) => s.value === ask.span)?.label.toLowerCase()

  const join = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTried(true)
    const form = e.currentTarget
    if (cleanName(name) === '') {
      requestAnimationFrame(() => revealOnShow(form.querySelector('input')))
      return
    }
    put(joinRoom(info, name, getNow()), cleanName(name))
    navigate(`/phong/${info.id}`, { replace: true })
  }

  return (
    <form onSubmit={join} noValidate className="space-y-6">
      <header>
        <h1 className="text-h1 font-bold text-balance">{hostName} rủ bạn chọn chỗ chơi</h1>
        <p className="mt-1 text-ink-soft tabular-nums">
          {fmtDay(ask.start, now)}, đi lúc {fmtTime(ask.start)}, {span}.
        </p>
      </header>
      <p>Có {deck.length} chỗ, thích thì quẹt phải, không thì quẹt trái. Không ai thấy bạn chọn gì.</p>
      <TextField
        label="Bạn tên gì?"
        value={name}
        maxLength={MAX_NAME}
        placeholder="tên cả nhóm hay gọi"
        error={tried && cleanName(name) === '' ? 'Cho mình cái tên để cả nhóm biết ai đã quẹt.' : undefined}
        onChange={(e) => setName(e.target.value)}
      />
      <Button type="submit">Vào quẹt</Button>
    </form>
  )
}
