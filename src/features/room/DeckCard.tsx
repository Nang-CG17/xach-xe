import { Clock, MapPin, Navigation, Wallet } from 'lucide-react'
import { HCM_CENTER, rideMinutes, roadKm } from '../../lib/geo'
import { fmtCost, fmtDuration, fmtKm, fmtMinutes } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { CATS } from '../../ui/cat'

/** Tên của một thẻ, dùng ở kết quả. */
export function useCardName(): (card: string) => string {
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  return (card) => {
    const id = card.slice(2)
    return (card.startsWith('d:') ? dests.get(id)?.name : spots.get(id)?.name) ?? 'Chỗ này máy bạn chưa có'
  }
}

/** Một chỗ hoặc một vùng để quẹt. Chỉ nói những gì giúp quyết: là gì, xa không, tốn không. */
export function DeckCard({ card }: { card: string }) {
  const id = card.slice(2)
  const spot = useCatalog((s) => (card.startsWith('p:') ? s.spots.get(id) : undefined))
  const dest = useCatalog((s) => (card.startsWith('d:') ? s.dests.get(id) : undefined))
  const home = useUser((s) => s.data.home)
  const it = spot ?? dest
  if (!it) {
    return (
      <Frame kicker="Chỗ mới" title="Máy bạn chưa có chỗ này">
        <p>Kho địa điểm trên máy bạn cũ hơn. Bỏ qua cũng được, hoặc tải lại trang lúc có mạng.</p>
      </Frame>
    )
  }
  const km = roadKm(home ?? HCM_CENTER, it)
  const Icon = spot ? CATS[spot.cat].icon : Navigation
  return (
    <Frame
      icon={<Icon size={24} aria-hidden="true" />}
      kicker={spot ? `${CATS[spot.cat].label} · ${spot.area}` : 'Đi xa'}
      title={it.name}
    >
      <p>{it.desc}</p>
      <ul className="mt-auto space-y-2 pt-2 tabular-nums">
        <li className="flex items-start gap-3">
          <MapPin size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-soft" />
          Cách {home ? 'khu bạn ở' : 'trung tâm'} {fmtKm(km)}, chạy xe {fmtMinutes(rideMinutes(km))}
        </li>
        {spot ? (
          <>
            <li className="flex items-start gap-3">
              <Wallet size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-soft" />
              {fmtCost(spot.cost)}
              {spot.cost && spot.cost[1] > 0 ? ' mỗi người' : ''}
            </li>
            <li className="flex items-start gap-3">
              <Clock size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-soft" />
              Thường ở lại {fmtDuration(spot.dur)}
            </li>
          </>
        ) : null}
      </ul>
    </Frame>
  )
}

interface FrameProps {
  icon?: React.ReactNode
  kicker: string
  title: string
  children: React.ReactNode
}

function Frame({ icon, kicker, title, children }: FrameProps) {
  return (
    <article className="flex h-full min-h-104 flex-col gap-3 rounded-card border-2 border-line-strong bg-surface p-5">
      {icon ? (
        <span className="flex size-12 items-center justify-center rounded-full bg-sun text-on-sun">{icon}</span>
      ) : null}
      <p className="text-ink-soft">{kicker}</p>
      <h2 className="text-h2 font-bold text-balance">{title}</h2>
      {children}
    </article>
  )
}
