import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { BackButton, useBack } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { focusOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { FinalView } from './FinalView'
import { Invite } from './Invite'
import { NextPerson } from './NextPerson'
import { ResultView } from './ResultView'
import { finalCode, hasVoted, INVITE, isOpen, myBallot, type Room, setPassing, undoVote, vote } from './room'
import { useRooms } from './rooms'
import { SwipeDeck } from './SwipeDeck'
import { useRoomLink } from './useRoomLink'
import { useRoomsReady } from './useRoomsReady'
import { WaitView } from './WaitView'

/** Một phòng: mời, quẹt, chờ, coi kết quả, chốt. Đang ở bước nào thì suy ra từ phiếu, nên tải lại là về đúng chỗ. */
export default function PlayPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const ready = useRoomsReady()
  const userReady = useUser((s) => s.ready)
  const status = useCatalog((s) => s.status)
  const room = useRooms((s) => s.rooms.find((r) => r.info.id === id))
  if (!ready || !userReady || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  if (!room) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy phòng này</h1>
        <p>
          Phòng đã qua ngày đi nên được dọn, hoặc nằm trên máy khác. Nếu chưa tới giờ đi thì mở lại link mời là vào
          được.
        </p>
        <Button onClick={() => navigate('/choi-chung')}>Về Chơi chung</Button>
      </div>
    )
  }
  return <Play key={id} room={room} />
}

function Play({ room }: { room: Room }) {
  const navigate = useNavigate()
  const { search, state } = useLocation()
  const edit = useRooms((s) => s.edit)
  const link = useRoomLink(room)
  const mine = myBallot(room)
  const { info } = room
  const change = (fn: (r: Room) => Room) => edit(info.id, fn)
  const passing = room.local || room.passing
  const code = finalCode(room)
  /** Đã từng thấy kèo chốt trong lần mở này, để nói cho khách biết khi chủ phòng đổi ý. */
  const [decided, setDecided] = useState(false)
  if (code && !decided) setDecided(true)
  const back = useBack(`/phong/${info.id}`)
  const voted = mine !== undefined && hasVoted(room, mine)
  // Cả phòng nằm trên một đường dẫn, nên sang bước khác phải tự cuộn về đầu.
  const step = code ? 'chot' : voted && isOpen(room) ? 'ket-qua' : `${room.me} ${voted}`
  const lastStep = useRef(step)
  useLayoutEffect(() => {
    if (lastStep.current === step) return
    lastStep.current = step
    window.scrollTo(0, 0)
  }, [step])

  if (!mine) return null
  if (code) return <FinalView room={room} link={link} onChange={change} />
  if (search === INVITE) {
    // Mới mở phòng thì đi tiếp tới quẹt; từ phòng chờ qua thì lùi về phòng chờ.
    const done = voted ? back : () => navigate(`/phong/${info.id}`, { replace: true })
    const pass = () => {
      change((r) => setPassing(r, true))
      done()
    }
    return <Invite room={room} link={link} onPass={pass} onDone={done} />
  }
  if (!voted) {
    return (
      <div className="flex min-h-page flex-col gap-4">
        <header>
          <BackButton fallback="/choi-chung" />
          <h1 key={mine.id} ref={focusOnShow} tabIndex={-1} className="text-h2 font-bold text-balance outline-none">
            {passing ? `${mine.name} quẹt nè` : 'Thích thì quẹt phải'}
          </h1>
          <VoteNote from={state} />
        </header>
        <SwipeDeck
          deck={info.deck}
          seen={mine.seen}
          onVote={(like) => change((r) => vote(r, like))}
          onUndo={() => change(undoVote)}
        />
      </div>
    )
  }
  if (isOpen(room)) return <ResultView room={room} link={link} reopened={decided} onChange={change} />
  if (passing) return <NextPerson key={room.me} room={room} onChange={change} />
  return (
    <>
      <VoteNote from={state} />
      <WaitView room={room} link={link} onChange={change} onInvite={() => navigate(`/phong/${info.id}${INVITE}`)} />
    </>
  )
}

/** Vừa mở link phiếu của ai đó thì nói là đã nhận. */
function VoteNote({ from }: { from: unknown }) {
  if (typeof from !== 'object' || from === null || !('votes' in from) || typeof from.votes !== 'string') return null
  return (
    <p role="status" className="mb-4 font-semibold text-ok">
      Đã nhận phiếu của {from.votes}.
    </p>
  )
}
