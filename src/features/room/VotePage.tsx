import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../ui/Button'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { useRoomsReady } from './useRoomsReady'
import { takeVote, type VoteResult } from './vote'

const WHY: Record<Exclude<VoteResult['why'], 'ok'>, string> = {
  bad: 'Link phiếu bị thiếu một khúc hoặc không đúng phòng. Nhờ người gửi chép lại hết link nha.',
  newer: 'Phiếu này của bản app mới hơn. Tải lại trang lúc có mạng rồi mở link lần nữa nha.',
  'no-room':
    'Phiếu này phải mở trên máy của người mở phòng. Nếu đúng là bạn mở phòng thì vào phòng, bấm "Nhận phiếu bằng link" rồi dán vào.',
}

/** Mở link phiếu người khác gửi: gộp vào phòng rồi đưa về phòng đó. */
export default function VotePage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const ready = useRoomsReady()
  const [got, setGot] = useState<VoteResult | null>(null)
  useEffect(() => {
    if (!ready) return
    let alive = true
    void takeVote(code).then((r) => {
      if (!alive) return
      if (r.why === 'ok') {
        navigate(`/phong/${r.roomId}`, { replace: true, state: { votes: r.names.join(', ') } })
      } else setGot(r)
    })
    return () => {
      alive = false
    }
  }, [ready, code, navigate])
  if (!got || got.why === 'ok') return <PageSkeleton />
  return (
    <div className="space-y-4">
      <h1 className="text-h1 font-bold text-balance">Chưa nhận được phiếu</h1>
      <p>{WHY[got.why]}</p>
      <Button onClick={() => navigate('/choi-chung')}>Coi các phòng của mình</Button>
    </div>
  )
}
