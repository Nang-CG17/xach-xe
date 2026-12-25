import { Check } from 'lucide-react'
import { useState } from 'react'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'
import { LinkStatus } from './LinkStatus'
import { hasVoted, isHost, labels, type Room, setOpen, setPassing, undoVote } from './room'
import type { RoomLink } from './useRoomLink'
import { ReceiveVote, SendVote } from './VoteByLink'

interface Props {
  room: Room
  link: RoomLink
  onChange: (fn: (r: Room) => Room) => void
  onInvite: () => void
}

/** Mình quẹt xong rồi, chờ cả nhóm. Chỉ thấy ai xong, không thấy ai chọn gì. */
export function WaitView({ room, link, onChange, onInvite }: Props) {
  const host = isHost(room)
  const { hostName, deck } = room.info
  const [byLink, setByLink] = useState(false)
  const names = labels(room)
  const done = room.ballots.filter((b) => hasVoted(room, b)).length
  const everyone = done === room.ballots.length
  const enough = done >= 2
  const title = !enough ? 'Chờ mọi người chút' : everyone ? 'Ai cũng quẹt xong rồi' : 'Còn vài người đang quẹt'
  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/choi-chung" />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          {title}
        </h1>
        <p className="mt-1 text-ink-soft">
          {host
            ? 'Đủ người thì bạn mở kết quả cho cả nhóm coi.'
            : `${hostName} mở kết quả là máy bạn hiện liền. Cứ để trang này mở nha.`}
        </p>
      </header>

      <ul aria-label="Trong phòng" className="space-y-3 rounded-card border border-line bg-surface p-4">
        {room.ballots.map((b) => (
          <li key={b.id} className="flex items-center gap-3 tabular-nums">
            {hasVoted(room, b) ? (
              <Check size={24} aria-hidden="true" className="shrink-0 text-ok" />
            ) : (
              <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-line-strong" />
            )}
            <span className="min-w-0 flex-1 font-semibold">
              {names.get(b.id)}
              {b.id === room.me ? ' (bạn)' : ''}
            </span>
            <span className="shrink-0 text-ink-soft">
              {hasVoted(room, b) ? 'Quẹt xong' : `Đang quẹt ${b.seen}/${deck.length}`}
            </span>
          </li>
        ))}
      </ul>

      <LinkStatus
        link={link}
        action={
          host ? (
            <Button variant="secondary" onClick={() => onChange((r) => setPassing(r, true))}>
              Chuyền máy
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setByLink(true)}>
              Gửi phiếu
            </Button>
          )
        }
      >
        <p>
          {host
            ? 'Ngồi cạnh nhau thì chuyền máy cho nhau quẹt cũng vui mà. Ở xa thì nhờ mọi người gửi phiếu bằng link.'
            : `Phiếu của bạn vẫn còn. Gửi nó cho ${hostName} bằng link cũng được.`}
        </p>
      </LinkStatus>

      {byLink ? host ? <ReceiveVote /> : <SendVote room={room} /> : null}

      <div className="space-y-2">
        <Button variant="secondary" className="w-full" onClick={onInvite}>
          Mời thêm người
        </Button>
        <Button variant="secondary" className="w-full" onClick={() => onChange(undoVote)}>
          Lùi lại sửa phiếu của mình
        </Button>
        {byLink ? null : (
          <Button variant="secondary" className="w-full" onClick={() => setByLink(true)}>
            {host ? 'Nhận phiếu bằng link' : 'Gửi phiếu bằng link'}
          </Button>
        )}
      </div>

      {host ? (
        <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
          {enough ? (
            <Button onClick={() => onChange(setOpen)}>{everyone ? 'Coi kết quả' : 'Khỏi chờ, coi kết quả'}</Button>
          ) : (
            <p className="flex min-h-14 items-center justify-center text-center text-ink-soft">
              Cần ít nhất hai người quẹt xong.
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}
