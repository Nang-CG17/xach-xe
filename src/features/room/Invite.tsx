import { useNow } from '../../lib/clock'
import { fmtDay, fmtTime } from '../../lib/time'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'
import { QrCode } from '../../ui/QrCode'
import { ShareLink } from '../../ui/ShareLink'
import { encodeRoom } from './protocol'
import { hasVoted, labels, myBallot, type Room } from './room'

/** Mời cả nhóm: quét mã khi ngồi cạnh nhau, gửi link khi ở xa. */
export function Invite({ room, onDone }: { room: Room; onDone: () => void }) {
  const now = useNow()
  const { ask } = room.info
  const mine = myBallot(room)
  const names = labels(room)
  const url = `${window.location.origin}${window.location.pathname}#/p/${encodeRoom(room.info)}`
  const when = `${fmtDay(ask.start, now)}, ${fmtTime(ask.start)}`
  const others = room.ballots.filter((b) => b.id !== room.me).map((b) => names.get(b.id))
  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback={`/phong/${room.info.id}`} />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          Mời cả nhóm vô
        </h1>
        <p className="mt-1 text-ink-soft tabular-nums">{when}. Ai có link là vào được, nên chỉ gửi người đi chung.</p>
      </header>
      <QrCode text={url} label="Mã QR vào phòng" />
      <ShareLink url={url} text={`${when} đi chơi nha. Vô quẹt chọn chỗ, mình cũng đang quẹt.`} />
      <p role="status" className="font-semibold">
        {others.length > 0 ? `Đã vào: ${others.join(', ')}` : 'Chưa ai vào. Cứ quẹt trước, bạn bè vào sau cũng kịp.'}
      </p>
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        <Button onClick={onDone}>{mine && hasVoted(room, mine) ? 'Xong, quay lại phòng' : 'Bắt đầu quẹt'}</Button>
      </div>
    </div>
  )
}
