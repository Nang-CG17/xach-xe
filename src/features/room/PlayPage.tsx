import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { FinalView } from './FinalView'
import { Invite } from './Invite'
import { NextPerson } from './NextPerson'
import { ResultView } from './ResultView'
import { finalCode, hasVoted, isHost, isOpen, myBallot, type Room, undoVote, vote } from './room'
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
        <p>Phòng đã qua ngày đi nên được dọn, hoặc nằm trên máy khác. Mở lại link mời thì vào lại được.</p>
        <Button onClick={() => navigate('/choi-chung')}>Về Chơi chung</Button>
      </div>
    )
  }
  return <Play key={id} room={room} />
}

function Play({ room }: { room: Room }) {
  const edit = useRooms((s) => s.edit)
  const link = useRoomLink(room)
  const mine = myBallot(room)
  const { info, local } = room
  const change = (fn: (r: Room) => Room) => edit(info.id, fn)
  /** Chủ phòng vừa mở phòng thì mời trước, quẹt sau. */
  const [inviting, setInviting] = useState(isHost(room) && !local && room.ballots.length === 1 && mine?.seen === 0)

  if (!mine) return null
  if (finalCode(room)) return <FinalView room={room} onChange={change} />
  if (inviting) return <Invite room={room} onStart={() => setInviting(false)} />
  if (!hasVoted(room, mine)) {
    return (
      <div className="space-y-4">
        <header>
          <BackButton fallback="/choi-chung" />
          <h1 className="text-h2 font-bold text-balance">{local ? `${mine.name} quẹt nè` : 'Thích thì quẹt phải'}</h1>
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
  if (isOpen(room)) return <ResultView room={room} onChange={change} />
  if (local) return <NextPerson key={room.me} room={room} onChange={change} />
  return <WaitView room={room} link={link} onChange={change} onInvite={() => setInviting(true)} />
}
