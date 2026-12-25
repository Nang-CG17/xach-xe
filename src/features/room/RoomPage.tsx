import { ChevronRight, Smartphone, UsersRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { fmtDay, fmtTime, HOUR } from '../../lib/time'
import { useOnline } from '../../lib/useOnline'
import { Button } from '../../ui/Button'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { finalCode, hasVoted, isHost, isOld, myBallot, type Room } from './room'
import { useRooms } from './rooms'
import { useRoomsReady } from './useRoomsReady'

/** Qua giờ đi chừng này thì coi như chơi xong. */
const PLAYED = 3 * HOUR

const STEPS = [
  'Chọn hôm nào đi, rảnh bao lâu.',
  'Mỗi người quẹt 10 chỗ, không ai thấy ai chọn gì.',
  'Chỗ nào ai cũng thích thì đi.',
]

/** Trang chính của Chơi chung: mở phòng, chuyền máy, và các phòng đang chơi dở. */
export default function RoomPage() {
  const navigate = useNavigate()
  const now = useNow()
  const online = useOnline()
  const ready = useRoomsReady()
  const rooms = useRooms((s) => s.rooms).filter((r) => !isOld(r, now))
  if (!ready) return <PageSkeleton />
  const live = rooms.filter((r) => r.info.ask.start + PLAYED > now)
  const past = rooms.filter((r) => !live.includes(r))
  const open = (
    <Button
      key="mo"
      variant={online ? 'primary' : 'secondary'}
      className="w-full"
      onClick={() => navigate('/choi-chung/mo')}
    >
      <UsersRound size={24} aria-hidden="true" />
      Mở phòng, mỗi người một máy
    </Button>
  )
  const pass = (
    <Button
      key="chuyen"
      variant={online ? 'secondary' : 'primary'}
      className="w-full"
      onClick={() => navigate('/choi-chung/chuyen-may')}
    >
      <Smartphone size={20} aria-hidden="true" />
      Chuyền một máy cho nhau
    </Button>
  )
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-h1 font-bold text-balance">Đi đâu cũng được hả?</h1>
        <p className="mt-1 text-ink-soft">Để cả nhóm cùng quẹt, khỏi ai phải nói "tuỳ".</p>
      </header>

      {live.length > 0 ? <RoomList title="Đang chơi" rooms={live} now={now} /> : null}

      <ol className="space-y-3 rounded-card border border-line bg-surface p-4">
        {STEPS.map((text, i) => (
          <li key={text} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sun font-semibold text-on-sun"
            >
              {i + 1}
            </span>
            {text}
          </li>
        ))}
      </ol>

      <div className="space-y-2">
        {online ? null : (
          <p className="font-semibold">Mất mạng thì mỗi người một máy chưa chơi được. Chuyền một máy cho nhau nha.</p>
        )}
        {/* Mất mạng thì chuyền máy lên làm nút chính. */}
        {online ? [open, pass] : [pass, open]}
        {online ? <p className="text-ink-soft">Ngồi cạnh nhau mà mạng yếu thì chuyền máy là gọn nhất.</p> : null}
      </div>

      {past.length > 0 ? <RoomList title="Mới chơi xong" rooms={past} now={now} /> : null}
    </div>
  )
}

function RoomList({ title, rooms, now }: { title: string; rooms: Room[]; now: number }) {
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-title font-semibold">{title}</h2>
      <ul className="space-y-3">
        {rooms.map((r) => (
          <li key={r.info.id}>
            <Link
              to={`/phong/${r.info.id}`}
              className="press flex min-h-12 items-center gap-3 rounded-card border-2 border-line-strong bg-surface p-4"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-lead font-semibold">
                  {r.local ? 'Chuyền máy' : isHost(r) ? 'Phòng của bạn' : `Phòng của ${r.info.hostName}`}
                </span>
                <span className="block text-ink-soft tabular-nums">
                  {fmtDay(r.info.ask.start, now)}, {fmtTime(r.info.ask.start)}. {stage(r)}
                </span>
              </span>
              <ChevronRight size={24} aria-hidden="true" className="shrink-0 text-ink-soft" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function stage(r: Room): string {
  if (finalCode(r)) return 'Chốt rồi'
  const mine = myBallot(r)
  if (!mine || !hasVoted(r, mine)) return `Đang quẹt ${mine?.seen ?? 0}/${r.info.deck.length}`
  const done = r.ballots.filter((b) => hasVoted(r, b)).length
  return `${done} người quẹt xong`
}
