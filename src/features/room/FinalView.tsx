import { useNavigate } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { decodeKeo } from '../../lib/share'
import { fmtDay, fmtTime } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'
import { isSame, planPath } from '../itinerary/plan'
import { ShareKeo } from '../itinerary/ShareKeo'
import { restoreKeo } from '../itinerary/shared'
import { finalCode, isHost, type Room, setFinal } from './room'

/** Đã chốt: cả nhóm thấy cùng một lịch trình. */
export function FinalView({ room, onChange }: { room: Room; onChange: (fn: (r: Room) => Room) => void }) {
  const navigate = useNavigate()
  const now = useNow()
  const plans = useUser((s) => s.data.plans)
  const update = useUser((s) => s.update)
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  const code = finalCode(room) ?? ''
  const shared = decodeKeo(code)
  const keo = shared && restoreKeo(shared, spots, dests)
  const host = isHost(room)
  const saved = keo && plans.find((p) => isSame(p.keo, keo))?.keo
  if (!keo) {
    return (
      <div className="space-y-4">
        <BackButton fallback="/choi-chung" />
        <h1 className="text-h1 font-bold text-balance">Chốt rồi mà máy bạn chưa mở được</h1>
        <p>Kho địa điểm trên máy bạn cũ hơn. Tải lại trang lúc có mạng rồi vào lại phòng nha.</p>
        <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/choi-chung" />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          Chốt! Đi {keo.title}
        </h1>
        <p className="mt-1 text-lead tabular-nums">
          {fmtDay(keo.start, now)}, xách xe đi lúc {fmtTime(keo.start)}.
        </p>
      </header>
      <ol className="space-y-3 rounded-card border border-line bg-surface p-4 tabular-nums">
        {keo.stops.map((s) => (
          <li key={`${s.placeId}-${s.arrive}`} className="flex gap-3">
            <span className="w-14 shrink-0 font-semibold">{fmtTime(s.arrive)}</span>
            {spots.get(s.placeId)?.name}
          </li>
        ))}
      </ol>
      {host && !room.local ? (
        <p className="text-ink-soft">
          Ai còn mở phòng là thấy liền. Người gửi phiếu bằng link thì gửi lại họ link kèo.
        </p>
      ) : null}
      {host ? <ShareKeo keo={keo} /> : null}
      {host ? (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            update((d) => ({ plans: d.plans.filter((p) => !isSame(p.keo, keo)) }))
            onChange((r) => setFinal(r, null))
          }}
        >
          Chọn chỗ khác
        </Button>
      ) : null}
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        <Button onClick={() => navigate(saved ? planPath(saved) : `/k/${code}`)}>Mở lịch trình và chỉ đường</Button>
      </div>
    </div>
  )
}
